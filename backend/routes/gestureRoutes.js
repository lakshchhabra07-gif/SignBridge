import { Router } from 'express'
import { getCategories, getGesture, getGestures, recordProgress } from '../controllers/gestureController.js'
import { asyncHandler } from '../utils/httpErrors.js'
import { authMiddleware } from '../middleware/authMiddleware.js'

const router = Router()
router.get('/categories', asyncHandler(getCategories))
router.post('/:id/progress', authMiddleware, asyncHandler(recordProgress))
router.get('/:id', asyncHandler(getGesture))
router.get('/', asyncHandler(getGestures))

export default router
