import { z } from 'zod'
import { pool } from '../config/db.js'
import { HttpError } from '../utils/httpErrors.js'

const schema = z.object({
  phraseText: z.string().trim().min(1).max(2000),
  category: z.string().trim().min(1).max(80).optional(),
})

export async function getPhrases(req, res) {
  const [rows] = await pool.execute(
    'SELECT phrase_id, phrase_text, category, created_at FROM saved_phrases WHERE user_id = ? ORDER BY created_at DESC',
    [req.user.id],
  )
  res.json({ phrases: rows })
}

export async function addPhrase(req, res) {
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) throw new HttpError(400, 'Validation failed', parsed.error.flatten().fieldErrors)
  const [result] = await pool.execute(
    'INSERT INTO saved_phrases (user_id, phrase_text, category) VALUES (?, ?, ?)',
    [req.user.id, parsed.data.phraseText, parsed.data.category || 'General'],
  )
  res.status(201).json({ phraseId: result.insertId })
}

export async function updatePhrase(req, res) {
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) throw new HttpError(400, 'Validation failed', parsed.error.flatten().fieldErrors)
  const [result] = await pool.execute(
    'UPDATE saved_phrases SET phrase_text = ?, category = ? WHERE phrase_id = ? AND user_id = ?',
    [parsed.data.phraseText, parsed.data.category || 'General', req.params.id, req.user.id],
  )
  if (!result.affectedRows) throw new HttpError(404, 'Phrase not found')
  res.json({ message: 'Phrase updated' })
}

export async function deletePhrase(req, res) {
  const [result] = await pool.execute(
    'DELETE FROM saved_phrases WHERE phrase_id = ? AND user_id = ?',
    [req.params.id, req.user.id],
  )
  if (!result.affectedRows) throw new HttpError(404, 'Phrase not found')
  res.json({ message: 'Phrase deleted' })
}
