import { z } from 'zod'
import { pool } from '../config/db.js'
import { HttpError } from '../utils/httpErrors.js'

const historySchema = z.object({
  sessionId: z.number().int().positive().nullable().optional(),
  gestureId: z.number().int().positive().nullable().optional(),
  inputText: z.string().max(2000).nullable().optional(),
  translatedText: z.string().trim().min(1).max(2000),
  translationType: z.enum(['sign','text','voice','conversation']),
  confidence: z.number().min(0).max(1).nullable().optional(),
})

export async function startSession(req, res) {
  const type = z.enum(['sign','text','voice','conversation','practice']).safeParse(req.body?.sessionType)
  if (!type.success) throw new HttpError(400, 'Invalid session type')
  const [result] = await pool.execute(
    'INSERT INTO translation_sessions (user_id, session_type) VALUES (?, ?)',
    [req.user.id, type.data],
  )
  res.status(201).json({ sessionId: result.insertId })
}

export async function endSession(req, res) {
  const duration = z.number().int().nonnegative().optional().safeParse(req.body?.durationMs)
  const [result] = await pool.execute(
    `UPDATE translation_sessions
     SET ended_at = NOW(), total_duration = ?
     WHERE session_id = ? AND user_id = ?`,
    [duration.success ? duration.data : 0, req.params.id, req.user.id],
  )
  if (!result.affectedRows) throw new HttpError(404, 'Session not found')
  res.json({ message: 'Session ended' })
}

export async function addHistory(req, res) {
  const parsed = historySchema.safeParse(req.body)
  if (!parsed.success) throw new HttpError(400, 'Validation failed', parsed.error.flatten().fieldErrors)
  const data = parsed.data
  const [result] = await pool.execute(
    `INSERT INTO translation_history
     (user_id, session_id, gesture_id, input_text, translated_text, translation_type, confidence)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [req.user.id, data.sessionId || null, data.gestureId || null,
     data.inputText || null, data.translatedText, data.translationType,
     data.confidence ?? null],
  )
  res.status(201).json({ historyId: result.insertId })
}

export async function getHistory(req, res) {
  const limit = Math.min(Number(req.query.limit || 50), 200)
  const offset = Math.max(Number(req.query.offset || 0), 0)
  const [rows] = await pool.execute(
    `SELECT h.history_id, h.session_id, h.gesture_id, h.input_text,
            h.translated_text, h.translation_type, h.confidence, h.created_at,
            g.gesture_name
     FROM translation_history h
     LEFT JOIN gestures g ON g.gesture_id = h.gesture_id
     WHERE h.user_id = ?
     ORDER BY h.created_at DESC
     LIMIT ? OFFSET ?`,
    [req.user.id, limit, offset],
  )
  res.json({ history: rows, limit, offset })
}

export async function deleteHistory(req, res) {
  const [result] = await pool.execute(
    'DELETE FROM translation_history WHERE history_id = ? AND user_id = ?',
    [req.params.id, req.user.id],
  )
  if (!result.affectedRows) throw new HttpError(404, 'History record not found')
  res.json({ message: 'History record deleted' })
}

export async function clearHistory(req, res) {
  const [result] = await pool.execute(
    'DELETE FROM translation_history WHERE user_id = ?',
    [req.user.id],
  )
  res.json({ message: 'History cleared', deletedCount: result.affectedRows })
}
