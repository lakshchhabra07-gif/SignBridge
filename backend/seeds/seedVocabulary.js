import { pool } from '../config/db.js'
import { seedGestureVocabulary } from './gestureVocabularySeed.js'

seedGestureVocabulary(pool)
  .then(async () => {
    console.log('Seeded missing baseline and pending vocabulary gestures.')
    await pool.end()
  })
  .catch(async (error) => {
    console.error('Vocabulary seed failed:', error.message)
    await pool.end()
    process.exitCode = 1
  })
