import { Router } from 'express'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { asyncHandler } from '../utils/httpErrors.js'
import { getSettings, updateSettings } from '../controllers/settingsController.js'

const router = Router()
router.use(authMiddleware)
router.get('/', asyncHandler(getSettings))
router.put('/', asyncHandler(updateSettings))
export default router
