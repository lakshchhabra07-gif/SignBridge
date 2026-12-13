import { Router } from 'express'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { asyncHandler } from '../utils/httpErrors.js'
import { addHistory, clearHistory, deleteHistory, endSession, getHistory, startSession } from '../controllers/historyController.js'

const router = Router()
router.use(authMiddleware)
router.post('/sessions', asyncHandler(startSession))
router.put('/sessions/:id/end', asyncHandler(endSession))
router.post('/', asyncHandler(addHistory))
router.get('/', asyncHandler(getHistory))
router.delete('/', asyncHandler(clearHistory))
router.delete('/:id', asyncHandler(deleteHistory))

export default router
