import { Router } from 'express'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { asyncHandler } from '../utils/httpErrors.js'
import { addPhrase, deletePhrase, getPhrases, updatePhrase } from '../controllers/phraseController.js'

const router = Router()
router.use(authMiddleware)
router.post('/', asyncHandler(addPhrase))
router.get('/', asyncHandler(getPhrases))
router.put('/:id', asyncHandler(updatePhrase))
router.delete('/:id', asyncHandler(deletePhrase))
export default router
