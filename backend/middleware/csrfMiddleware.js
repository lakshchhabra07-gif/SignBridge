import crypto from 'node:crypto'
import { HttpError } from '../utils/httpErrors.js'

export function issueCsrfToken(req, res) {
  const token = crypto.randomBytes(32).toString('base64url')
  res.cookie('signbridge_csrf', token, {
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  })
  res.json({ csrfToken: token })
}

export function csrfProtection(allowedOrigins) {
  return (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()

    const origin = req.get('origin')
    if (origin && !allowedOrigins.includes(origin)) {
      return next(new HttpError(403, 'Cross-origin request blocked'))
    }

    const cookieToken = req.cookies?.signbridge_csrf
    const headerToken = req.get('x-csrf-token')
    if (!cookieToken || !headerToken || cookieToken.length !== headerToken.length) {
      return next(new HttpError(403, 'Invalid CSRF token'))
    }

    const cookieBuffer = Buffer.from(cookieToken)
    const headerBuffer = Buffer.from(headerToken)
    if (!crypto.timingSafeEqual(cookieBuffer, headerBuffer)) {
      return next(new HttpError(403, 'Invalid CSRF token'))
    }
    next()
  }
}
