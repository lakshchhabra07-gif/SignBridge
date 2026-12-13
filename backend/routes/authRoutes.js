import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import {
  changePassword,
  login,
  logout,
  me,
  requestPasswordReset,
  resetPassword,
  signup,
  updateProfile,
} from '../controllers/authController.js'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { asyncHandler } from '../utils/httpErrors.js'

const router = Router()
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' },
})
const passwordResetRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many password reset requests. Please try again later.' },
})
const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many password reset attempts. Please try again later.' },
})

router.post('/signup', authLimiter, asyncHandler(signup))
router.post('/login', authLimiter, asyncHandler(login))
router.post('/logout', asyncHandler(logout))
router.get('/me', authMiddleware, asyncHandler(me))
router.put('/profile', authMiddleware, asyncHandler(updateProfile))
router.put('/password', authMiddleware, asyncHandler(changePassword))
router.post('/forgot-password', passwordResetRequestLimiter, asyncHandler(requestPasswordReset))
router.post('/reset-password', passwordResetLimiter, asyncHandler(resetPassword))

export default router
