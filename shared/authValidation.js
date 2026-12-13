export const AUTH_VALIDATION_MESSAGES = {
  fullNameRequired: 'Enter your full name.',
  fullNameMin: 'Full name must be at least 2 characters.',
  fullNameMax: 'Full name must be 120 characters or fewer.',
  fullNameInvalid: 'Use letters, spaces, apostrophes, hyphens or periods in your full name.',
  emailInvalid: 'Enter a valid email address.',
  emailMax: 'Email must be 255 characters or fewer.',
  phoneInvalid: 'Enter a valid Indian mobile number: 10 digits starting with 6-9, optionally with +91.',
  passwordMin: 'Use at least 8 characters.',
  passwordMax: 'Use no more than 72 characters.',
  passwordBytes: 'Password must be no more than 72 UTF-8 bytes.',
  passwordUppercase: 'Add at least one uppercase letter.',
  passwordLowercase: 'Add at least one lowercase letter.',
  passwordDigit: 'Add at least one number.',
  passwordSpecial: 'Add at least one special character.',
  confirmPasswordRequired: 'Confirm your password.',
  passwordMismatch: 'Passwords do not match.',
  formInvalid: 'Please correct the highlighted fields.',
}

export function isValidFullName(value) {
  if (typeof value !== 'string') return false
  const fullName = value.trim()
  if (fullName.length < 2 || fullName.length > 120) return false
  if ((fullName.match(/\p{L}/gu) || []).length < 2) return false
  return FULL_NAME_PATTERN.test(fullName)
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const FULL_NAME_PATTERN = /^[\p{L}\p{M} .'’-]+$/u

const utf8ByteLength = (value) => new TextEncoder().encode(value).length

export const PASSWORD_RULES = [
  { message: AUTH_VALIDATION_MESSAGES.passwordMin, test: (value) => value.length >= 8 },
  { message: AUTH_VALIDATION_MESSAGES.passwordMax, test: (value) => value.length <= 72 },
  { message: AUTH_VALIDATION_MESSAGES.passwordBytes, test: (value) => utf8ByteLength(value) <= 72 },
  { message: AUTH_VALIDATION_MESSAGES.passwordUppercase, test: (value) => /[A-Z]/.test(value) },
  { message: AUTH_VALIDATION_MESSAGES.passwordLowercase, test: (value) => /[a-z]/.test(value) },
  { message: AUTH_VALIDATION_MESSAGES.passwordDigit, test: (value) => /\d/.test(value) },
  { message: AUTH_VALIDATION_MESSAGES.passwordSpecial, test: (value) => /[^A-Za-z0-9\s]/.test(value) },
]

export function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

export function isValidEmail(value) {
  if (typeof value !== 'string') return false
  const email = value.trim()
  if (!email || email.length > 255 || email.includes('..')) return false
  return EMAIL_PATTERN.test(email)
}

export function normalizeIndianPhone(value) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed || !/^\+?[0-9\s().-]+$/.test(trimmed)) return null

  const compact = trimmed.replace(/[\s().-]/g, '')
  let nationalNumber
  if (compact.startsWith('+91')) {
    nationalNumber = compact.slice(3)
  } else if (compact.startsWith('91') && compact.length === 12) {
    nationalNumber = compact.slice(2)
  } else if (compact.startsWith('+')) {
    return null
  } else {
    nationalNumber = compact
  }

  if (!/^[6-9]\d{9}$/.test(nationalNumber)) return null
  return `+91${nationalNumber}`
}

export function getPasswordErrors(value) {
  if (typeof value !== 'string') return [AUTH_VALIDATION_MESSAGES.passwordMin]
  return PASSWORD_RULES
    .filter((rule) => !rule.test(value))
    .map((rule) => rule.message)
}

export function validateSignupPayload(payload = {}) {
  const fieldErrors = {}
  const addError = (field, message) => {
    fieldErrors[field] = [...(fieldErrors[field] || []), message]
  }

  const fullName = typeof payload.fullName === 'string' ? payload.fullName.trim() : ''
  if (!fullName) addError('fullName', AUTH_VALIDATION_MESSAGES.fullNameRequired)
  else if (fullName.length < 2) addError('fullName', AUTH_VALIDATION_MESSAGES.fullNameMin)
  else if (fullName.length > 120) addError('fullName', AUTH_VALIDATION_MESSAGES.fullNameMax)
  else if (!isValidFullName(fullName)) addError('fullName', AUTH_VALIDATION_MESSAGES.fullNameInvalid)

  const email = normalizeEmail(payload.email)
  if (!email) addError('email', AUTH_VALIDATION_MESSAGES.emailInvalid)
  else if (email.length > 255) addError('email', AUTH_VALIDATION_MESSAGES.emailMax)
  else if (!isValidEmail(email)) addError('email', AUTH_VALIDATION_MESSAGES.emailInvalid)

  const phone = normalizeIndianPhone(payload.phone)
  if (!phone) addError('phone', AUTH_VALIDATION_MESSAGES.phoneInvalid)

  const password = typeof payload.password === 'string' ? payload.password : ''
  for (const message of getPasswordErrors(password)) addError('password', message)

  const confirmPassword = typeof payload.confirmPassword === 'string'
    ? payload.confirmPassword
    : ''
  if (!confirmPassword) addError('confirmPassword', AUTH_VALIDATION_MESSAGES.confirmPasswordRequired)
  else if (password !== confirmPassword) {
    addError('confirmPassword', AUTH_VALIDATION_MESSAGES.passwordMismatch)
  }

  return {
    fieldErrors,
    normalized: { fullName, email, phone },
  }
}
