import { Router } from 'express'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { asyncHandler } from '../utils/httpErrors.js'
import { getStats } from '../controllers/dashboardController.js'

const router = Router()
router.use(authMiddleware)
router.get('/stats', asyncHandler(getStats))
export default router
