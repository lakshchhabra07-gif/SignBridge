import jwt from 'jsonwebtoken'
import { HttpError } from '../utils/httpErrors.js'
import { pool } from '../config/db.js'

export async function authMiddleware(req, res, next) {
  const token = req.cookies?.signbridge_token
  if (!token) return next(new HttpError(401, 'Authentication required'))

  let payload
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    return next(new HttpError(401, 'Your session is invalid or has expired'))
  }

  try {
    const [rows] = await pool.execute(
      'SELECT user_id, email, account_status FROM users WHERE user_id = ? LIMIT 1',
      [payload.sub],
    )
    if (!rows.length || rows[0].account_status !== 'active') {
      return next(new HttpError(401, 'Account is inactive or the session is invalid'))
    }
    req.user = { id: rows[0].user_id, email: rows[0].email }
    next()
  } catch (error) {
    next(error)
  }
}
