import assert from 'node:assert/strict'
import { getGesture, getGestures } from '../backend/controllers/gestureController.js'
import { pool } from '../backend/config/db.js'

const originalExecute = pool.execute
const pendingRow = {
  gesture_id: 38,
  gesture_name: 'Water',
  category_name: 'Daily Communication',
  emoji: '💧',
  gesture_code: 'isl.water',
  validation_status: 'pending-validation',
  is_active: 0,
}
let lastQuery = ''
let responseBody

pool.execute = async (query) => {
  lastQuery = query
  return [[pendingRow]]
}

const response = {
  json(body) {
    responseBody = body
  },
}

try {
  await getGestures({ query: { includeInactive: 'true' } }, response)
  assert.equal(responseBody.count, 1)
  assert.equal(responseBody.gestures[0].gesture_code, 'isl.water')
  assert.equal(responseBody.gestures[0].emoji, '💧')
  assert.equal(responseBody.gestures[0].validation_status, 'pending-validation')
  assert.doesNotMatch(lastQuery, /WHERE g\.validation_status = 'active'/)

  await getGestures({ query: {} }, response)
  assert.match(lastQuery, /WHERE g\.validation_status = 'active'/)

  await getGesture({ params: { id: '38' } }, response)
  assert.equal(responseBody.gesture.validation_status, 'pending-validation')
  assert.doesNotMatch(lastQuery, /g\.is_active = TRUE/)
} finally {
  pool.execute = originalExecute
  await pool.end()
}

console.log('Gesture API checks passed: pending records and status metadata are returned')
