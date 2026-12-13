import { z } from 'zod'
import { pool } from '../config/db.js'
import { HttpError } from '../utils/httpErrors.js'

export async function createConversation(req, res) {
  const title = z.string().trim().min(1).max(180).safeParse(req.body?.title)
  if (!title.success) throw new HttpError(400, 'Conversation title is required')
  const [result] = await pool.execute(
    'INSERT INTO conversations (user_id, title) VALUES (?, ?)',
    [req.user.id, title.data],
  )
  res.status(201).json({ conversationId: result.insertId })
}

export async function getConversations(req, res) {
  const [rows] = await pool.execute(
    `SELECT c.conversation_id, c.title, c.created_at, c.updated_at,
            COUNT(m.message_id) AS message_count
     FROM conversations c
     LEFT JOIN conversation_messages m ON m.conversation_id = c.conversation_id
     WHERE c.user_id = ?
     GROUP BY c.conversation_id
     ORDER BY c.updated_at DESC`,
    [req.user.id],
  )
  res.json({ conversations: rows })
}

export async function getMessages(req, res) {
  const [owned] = await pool.execute(
    'SELECT conversation_id FROM conversations WHERE conversation_id = ? AND user_id = ?',
    [req.params.id, req.user.id],
  )
  if (!owned.length) throw new HttpError(404, 'Conversation not found')
  const [rows] = await pool.execute(
    `SELECT message_id, sender_type, message_text, created_at
     FROM conversation_messages WHERE conversation_id = ?
     ORDER BY created_at ASC`,
    [req.params.id],
  )
  res.json({ messages: rows })
}

export async function addMessage(req, res) {
  const parsed = z.object({
    senderType: z.enum(['me','them','system']),
    messageText: z.string().trim().min(1).max(4000),
  }).safeParse(req.body)
  if (!parsed.success) throw new HttpError(400, 'Validation failed', parsed.error.flatten().fieldErrors)

  const [owned] = await pool.execute(
    'SELECT conversation_id FROM conversations WHERE conversation_id = ? AND user_id = ?',
    [req.params.id, req.user.id],
  )
  if (!owned.length) throw new HttpError(404, 'Conversation not found')
  const [result] = await pool.execute(
    'INSERT INTO conversation_messages (conversation_id, sender_type, message_text) VALUES (?, ?, ?)',
    [req.params.id, parsed.data.senderType, parsed.data.messageText],
  )
  await pool.execute(
    'UPDATE conversations SET updated_at = NOW() WHERE conversation_id = ?',
    [req.params.id],
  )
  res.status(201).json({ messageId: result.insertId })
}

export async function deleteConversation(req, res) {
  const [result] = await pool.execute(
    'DELETE FROM conversations WHERE conversation_id = ? AND user_id = ?',
    [req.params.id, req.user.id],
  )
  if (!result.affectedRows) throw new HttpError(404, 'Conversation not found')
  res.json({ message: 'Conversation deleted' })
}
