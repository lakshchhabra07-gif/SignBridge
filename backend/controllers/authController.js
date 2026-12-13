import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import crypto from 'node:crypto'
import nodemailer from 'nodemailer'
import { z } from 'zod'
import { pool } from '../config/db.js'
import { HttpError } from '../utils/httpErrors.js'
import {
  AUTH_VALIDATION_MESSAGES,
  isValidEmail,
  isValidFullName,
  normalizeEmail,
  normalizeIndianPhone,
  PASSWORD_RULES,
} from '../../shared/authValidation.js'

const phoneDigitsSql = "REGEXP_REPLACE(phone, '[^0-9]', '')"
const phoneNationalDigitsSql = `CASE
  WHEN CHAR_LENGTH(${phoneDigitsSql}) = 10 THEN ${phoneDigitsSql}
  WHEN CHAR_LENGTH(${phoneDigitsSql}) = 12 AND LEFT(${phoneDigitsSql}, 2) = '91'
    THEN RIGHT(${phoneDigitsSql}, 10)
  ELSE NULL
END`

const signupSchema = z.object({
  fullName: z.string()
    .trim()
    .min(2, AUTH_VALIDATION_MESSAGES.fullNameMin)
    .max(120, AUTH_VALIDATION_MESSAGES.fullNameMax)
    .refine(isValidFullName, AUTH_VALIDATION_MESSAGES.fullNameInvalid),
  email: z.string()
    .trim()
    .max(255, AUTH_VALIDATION_MESSAGES.emailMax)
    .refine(isValidEmail, AUTH_VALIDATION_MESSAGES.emailInvalid)
    .transform(normalizeEmail),
  phone: z.string()
    .trim()
    .transform(normalizeIndianPhone)
    .refine((value) => value !== null, AUTH_VALIDATION_MESSAGES.phoneInvalid),
  password: PASSWORD_RULES.reduce(
    (schema, rule) => schema.refine(rule.test, rule.message),
    z.string(),
  ),
  confirmPassword: z.string().min(1, AUTH_VALIDATION_MESSAGES.confirmPasswordRequired),
}).refine((value) => value.password === value.confirmPassword, {
  message: AUTH_VALIDATION_MESSAGES.passwordMismatch,
  path: ['confirmPassword'],
})

const loginSchema = z.object({
  loginId: z.string().trim().min(3).max(255),
  password: z.string().min(1).max(72),
})

const profileSchema = z.object({
  fullName: z.string()
    .trim()
    .min(2, AUTH_VALIDATION_MESSAGES.fullNameMin)
    .max(120, AUTH_VALIDATION_MESSAGES.fullNameMax)
    .refine(isValidFullName, AUTH_VALIDATION_MESSAGES.fullNameInvalid),
  email: z.string()
    .trim()
    .max(255, AUTH_VALIDATION_MESSAGES.emailMax)
    .refine(isValidEmail, AUTH_VALIDATION_MESSAGES.emailInvalid)
    .transform(normalizeEmail),
  phone: z.string()
    .trim()
    .transform(normalizeIndianPhone)
    .refine((value) => value !== null, AUTH_VALIDATION_MESSAGES.phoneInvalid),
})

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(72),
  newPassword: PASSWORD_RULES.reduce(
    (schema, rule) => schema.refine(rule.test, rule.message),
    z.string(),
  ),
  confirmPassword: z.string().min(1, AUTH_VALIDATION_MESSAGES.confirmPasswordRequired),
}).refine((value) => value.newPassword === value.confirmPassword, {
  message: AUTH_VALIDATION_MESSAGES.passwordMismatch,
  path: ['confirmPassword'],
})

const requestPasswordResetSchema = z.object({
  email: z.string()
    .trim()
    .max(255, AUTH_VALIDATION_MESSAGES.emailMax)
    .refine(isValidEmail, AUTH_VALIDATION_MESSAGES.emailInvalid)
    .transform(normalizeEmail),
})

const resetPasswordSchema = z.object({
  token: z.string().trim().length(64, 'Invalid or expired reset token'),
  password: PASSWORD_RULES.reduce(
    (schema, rule) => schema.refine(rule.test, rule.message),
    z.string(),
  ),
  confirmPassword: z.string().min(1, AUTH_VALIDATION_MESSAGES.confirmPasswordRequired),
}).refine((value) => value.password === value.confirmPassword, {
  message: AUTH_VALIDATION_MESSAGES.passwordMismatch,
  path: ['confirmPassword'],
})

function validate(schema, body) {
  const result = schema.safeParse(body)
  if (!result.success) {
    throw new HttpError(400, 'Validation failed', result.error.flatten().fieldErrors)
  }
  return result.data
}

function createToken(user) {
  return jwt.sign(
    { email: user.email },
    process.env.JWT_SECRET,
    { subject: String(user.user_id), expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
  )
}

function setAuthCookie(res, token) {
  res.cookie('signbridge_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  })
}

function publicUser(row) {
  return {
    id: row.user_id,
    name: row.full_name,
    email: row.email,
    phone: row.phone,
    createdAt: row.created_at,
  }
}

function passwordResetEmailConfigured() {
  return Boolean(
    process.env.SMTP_HOST
    && process.env.SMTP_USER
    && process.env.SMTP_PASS
    && (process.env.SMTP_FROM || process.env.SMTP_USER),
  )
}

function passwordResetUrl(token) {
  const baseUrl = (process.env.PASSWORD_RESET_URL
    || process.env.FRONTEND_URL
    || 'http://localhost:5173')
    .split(',')[0]
    .trim()
    .replace(/\/+$/, '')
  return `${baseUrl}/?resetToken=${encodeURIComponent(token)}`
}

async function sendPasswordResetEmail(email, token) {
  if (!passwordResetEmailConfigured()) {
    throw new HttpError(503, 'Password reset email is unavailable because SMTP is not configured.')
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })
  const resetUrl = passwordResetUrl(token)
  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: email,
    subject: 'Reset your SignBridge password',
    text: `Use this link to reset your SignBridge password. It expires in 30 minutes:\n\n${resetUrl}`,
    html: `<p>Use this link to reset your SignBridge password. It expires in 30 minutes.</p><p><a href="${resetUrl}">Reset password</a></p>`,
  })
}

export async function signup(req, res) {
  const data = validate(signupSchema, req.body)
  const connection = await pool.getConnection()
  let transactionOpen = false

  try {
    await connection.beginTransaction()
    transactionOpen = true
    const [existing] = await connection.execute(
      `SELECT user_id FROM users
       WHERE email = ? OR ${phoneNationalDigitsSql} = ?
       LIMIT 1`,
      [data.email, data.phone.slice(3)],
    )
    if (existing.length) {
      throw new HttpError(409, 'An account with this email or phone number already exists')
    }

    const passwordHash = await bcrypt.hash(data.password, 12)
    const [result] = await connection.execute(
      `INSERT INTO users (full_name, email, phone, password_hash)
       VALUES (?, ?, ?, ?)`,
      [data.fullName, data.email, data.phone, passwordHash],
    )
    const userId = result.insertId

    await connection.execute(
      `INSERT INTO user_profiles (user_id, preferred_language)
       VALUES (?, 'en-US')`,
      [userId],
    )
    await connection.execute(
      `INSERT INTO user_settings (user_id, theme, preferred_language, recognition_sensitivity, speech_enabled)
       VALUES (?, 'system', 'en-US', 5, TRUE)`,
      [userId],
    )

    const user = {
      user_id: userId,
      full_name: data.fullName,
      email: data.email,
      phone: data.phone,
      created_at: new Date(),
    }
    const token = createToken(user)

    await connection.commit()
    transactionOpen = false

    setAuthCookie(res, token)
    return res.status(201).json({ user: publicUser(user) })
  } catch (error) {
    if (transactionOpen) {
      try {
        await connection.rollback()
      } catch {
        console.error('[auth] signup rollback failed', {
          method: req.method,
          path: req.path,
        })
      }
    }
    if (error?.code === 'ER_DUP_ENTRY') {
      throw new HttpError(409, 'An account with this email or phone number already exists')
    }
    throw error
  } finally {
    connection.release()
  }
}

export async function login(req, res) {
  const data = validate(loginSchema, req.body)
  const loginId = data.loginId.toLowerCase()
  const normalizedPhone = normalizeIndianPhone(data.loginId)
  const phoneNationalDigits = normalizedPhone ? normalizedPhone.slice(3) : null

  const [rows] = await pool.execute(
    `SELECT user_id, full_name, email, phone, password_hash, created_at
     FROM users
     WHERE (email = ? OR phone = ? OR ${phoneNationalDigitsSql} = ?)
       AND account_status = 'active'
     LIMIT 1`,
    [loginId, normalizedPhone || data.loginId, phoneNationalDigits],
  )
  if (!rows.length) throw new HttpError(401, 'Invalid email/phone or password')

  const matches = await bcrypt.compare(data.password, rows[0].password_hash)
  if (!matches) throw new HttpError(401, 'Invalid email/phone or password')

  setAuthCookie(res, createToken(rows[0]))
  res.json({ user: publicUser(rows[0]) })
}

export async function logout(req, res) {
  res.clearCookie('signbridge_token', { path: '/' })
  res.json({ message: 'Logged out successfully' })
}

export async function updateProfile(req, res) {
  const data = validate(profileSchema, req.body)
  try {
    const [existing] = await pool.execute(
      `SELECT user_id FROM users
       WHERE user_id <> ? AND (email = ? OR ${phoneNationalDigitsSql} = ?)
       LIMIT 1`,
      [req.user.id, data.email, data.phone.slice(3)],
    )
    if (existing.length) {
      throw new HttpError(409, 'An account with this email or phone number already exists')
    }

    await pool.execute(
      `UPDATE users
       SET full_name = ?, email = ?, phone = ?
       WHERE user_id = ? AND account_status = 'active'`,
      [data.fullName, data.email, data.phone, req.user.id],
    )
    const [rows] = await pool.execute(
      `SELECT user_id, full_name, email, phone, created_at
       FROM users WHERE user_id = ? AND account_status = 'active'
       LIMIT 1`,
      [req.user.id],
    )
    if (!rows.length) throw new HttpError(404, 'Account not found')
    return res.json({ user: publicUser(rows[0]) })
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      throw new HttpError(409, 'An account with this email or phone number already exists')
    }
    throw error
  }
}

export async function changePassword(req, res) {
  const data = validate(changePasswordSchema, req.body)
  const [rows] = await pool.execute(
    `SELECT password_hash FROM users
     WHERE user_id = ? AND account_status = 'active'
     LIMIT 1`,
    [req.user.id],
  )
  if (!rows.length) throw new HttpError(401, 'Authentication required')

  const matches = await bcrypt.compare(data.currentPassword, rows[0].password_hash)
  if (!matches) throw new HttpError(401, 'Current password is incorrect')

  const passwordHash = await bcrypt.hash(data.newPassword, 12)
  await pool.execute(
    'UPDATE users SET password_hash = ? WHERE user_id = ?',
    [passwordHash, req.user.id],
  )
  return res.json({ message: 'Password changed successfully.' })
}

export async function requestPasswordReset(req, res) {
  const data = validate(requestPasswordResetSchema, req.body)
  if (!passwordResetEmailConfigured()) {
    throw new HttpError(503, 'Password reset email is unavailable because SMTP is not configured.')
  }

  const [rows] = await pool.execute(
    `SELECT user_id, email FROM users
     WHERE email = ? AND account_status = 'active'
     LIMIT 1`,
    [data.email],
  )
  if (!rows.length) {
    return res.json({ message: 'If an account exists for that email, a reset link has been sent.' })
  }

  const token = crypto.randomBytes(32).toString('hex')
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000)
  const connection = await pool.getConnection()
  let transactionOpen = false

  try {
    await connection.beginTransaction()
    transactionOpen = true
    await connection.execute(
      'DELETE FROM password_reset_tokens WHERE user_id = ?',
      [rows[0].user_id],
    )
    await connection.execute(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
       VALUES (?, ?, ?)`,
      [rows[0].user_id, tokenHash, expiresAt],
    )
    await connection.commit()
    transactionOpen = false
  } catch (error) {
    if (transactionOpen) await connection.rollback()
    throw error
  } finally {
    connection.release()
  }

  try {
    await sendPasswordResetEmail(rows[0].email, token)
  } catch (error) {
    await pool.execute(
      'DELETE FROM password_reset_tokens WHERE token_hash = ?',
      [tokenHash],
    )
    throw error
  }

  return res.json({ message: 'If an account exists for that email, a reset link has been sent.' })
}

export async function resetPassword(req, res) {
  const data = validate(resetPasswordSchema, req.body)
  const tokenHash = crypto.createHash('sha256').update(data.token).digest('hex')
  const connection = await pool.getConnection()
  let transactionOpen = false

  try {
    await connection.beginTransaction()
    transactionOpen = true
    const [tokens] = await connection.execute(
      `SELECT token_id, user_id FROM password_reset_tokens
       WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW()
       LIMIT 1
       FOR UPDATE`,
      [tokenHash],
    )
    if (!tokens.length) {
      throw new HttpError(400, 'The reset token is invalid or has expired.')
    }

    const [users] = await connection.execute(
      `SELECT user_id FROM users
       WHERE user_id = ? AND account_status = 'active'
       LIMIT 1
       FOR UPDATE`,
      [tokens[0].user_id],
    )
    if (!users.length) {
      throw new HttpError(400, 'The reset token is invalid or has expired.')
    }

    const passwordHash = await bcrypt.hash(data.password, 12)
    await connection.execute(
      'UPDATE users SET password_hash = ? WHERE user_id = ?',
      [passwordHash, tokens[0].user_id],
    )
    const [used] = await connection.execute(
      `UPDATE password_reset_tokens
       SET used_at = NOW()
       WHERE token_id = ? AND used_at IS NULL AND expires_at > NOW()`,
      [tokens[0].token_id],
    )
    if (used.affectedRows !== 1) {
      throw new HttpError(400, 'The reset token is invalid or has expired.')
    }

    await connection.commit()
    transactionOpen = false
    return res.json({ message: 'Password reset successful. You can now log in.' })
  } catch (error) {
    if (transactionOpen) await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

export async function me(req, res) {
  const [rows] = await pool.execute(
    `SELECT user_id, full_name, email, phone, created_at
     FROM users WHERE user_id = ? AND account_status = 'active'
     LIMIT 1`,
    [req.user.id],
  )
  if (!rows.length) throw new HttpError(401, 'Authentication required')
  res.json({ user: publicUser(rows[0]) })
}
