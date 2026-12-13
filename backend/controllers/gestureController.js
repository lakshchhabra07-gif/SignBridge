import { pool } from '../config/db.js'
import { HttpError } from '../utils/httpErrors.js'

export async function getCategories(req, res) {
  const [rows] = await pool.execute(
    'SELECT category_id, category_name, description FROM gesture_categories ORDER BY category_name',
  )
  res.json({ categories: rows })
}

export async function getGestures(req, res) {
  const activeFilter = req.query.includeInactive === 'true'
    ? ''
    : "WHERE g.validation_status = 'active'"
  const [rows] = await pool.execute(
    `SELECT g.gesture_id, g.gesture_name, g.category_id, c.category_name,
            g.description, g.example_sentence, g.recognition_type,
            g.recognition_pattern, g.difficulty, g.reference_url,
            g.visual_instruction, g.reference_status, g.is_active,
            g.webcam_supported, g.recognition_implementation, g.physical_test_status,
            g.validation_status, g.gesture_code, g.emoji
     FROM gestures g
     JOIN gesture_categories c ON c.category_id = g.category_id
     ${activeFilter}
     ORDER BY c.category_name, g.gesture_name`,
  )
  res.json({ gestures: rows, count: rows.length })
}

export async function getGesture(req, res) {
  const [rows] = await pool.execute(
    `SELECT g.gesture_id, g.gesture_name, g.category_id, c.category_name,
            g.description, g.example_sentence, g.recognition_type,
            g.recognition_pattern, g.difficulty, g.reference_url,
            g.visual_instruction, g.reference_status, g.is_active,
            g.webcam_supported, g.recognition_implementation, g.physical_test_status,
            g.validation_status, g.gesture_code, g.emoji
     FROM gestures g
     JOIN gesture_categories c ON c.category_id = g.category_id
     WHERE g.gesture_id = ?
     LIMIT 1`,
    [req.params.id],
  )
  if (!rows.length) throw new HttpError(404, 'Gesture not found')
  res.json({ gesture: rows[0] })
}

export async function recordProgress(req, res) {
  const { correct = false } = req.body
  const gestureId = Number(req.params.id)
  if (!Number.isInteger(gestureId) || gestureId < 1) {
    throw new HttpError(400, 'Valid gesture id is required')
  }

  const [gestureRows] = await pool.execute(
    'SELECT gesture_id FROM gestures WHERE gesture_id = ? AND is_active = TRUE',
    [gestureId],
  )
  if (!gestureRows.length) throw new HttpError(404, 'Gesture not found')

  await pool.execute(
    `INSERT INTO user_gesture_progress
       (user_id, gesture_id, practice_count, correct_count, last_practiced_at, mastery_level)
     VALUES (?, ?, 1, ?, NOW(), ?)
     ON DUPLICATE KEY UPDATE
       practice_count = practice_count + 1,
       correct_count = correct_count + ?,
       last_practiced_at = NOW(),
       mastery_level = LEAST(100, ROUND(
         ((correct_count + ?) / (practice_count + 1)) * 100
       ))`,
    [req.user.id, gestureId, correct ? 1 : 0, correct ? 100 : 0,
     correct ? 1 : 0, correct ? 1 : 0],
  )

  const [rows] = await pool.execute(
    `SELECT practice_count, correct_count, mastery_level, last_practiced_at
     FROM user_gesture_progress
     WHERE user_id = ? AND gesture_id = ?`,
    [req.user.id, gestureId],
  )
  res.json({ progress: rows[0] })
}
