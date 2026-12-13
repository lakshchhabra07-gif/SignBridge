import { Router } from 'express'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { asyncHandler } from '../utils/httpErrors.js'
import {
  addMessage,
  createConversation,
  deleteConversation,
  getConversations,
  getMessages,
} from '../controllers/conversationController.js'

const router = Router()
router.use(authMiddleware)
router.post('/', asyncHandler(createConversation))
router.get('/', asyncHandler(getConversations))
router.get('/:id/messages', asyncHandler(getMessages))
router.post('/:id/messages', asyncHandler(addMessage))
router.delete('/:id', asyncHandler(deleteConversation))
export default router
