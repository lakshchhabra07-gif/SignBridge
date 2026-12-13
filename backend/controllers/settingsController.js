import { z } from 'zod'
import { pool } from '../config/db.js'
import { HttpError } from '../utils/httpErrors.js'

const settingsSchema = z.object({
  theme: z.enum(['light','dark','system']).optional(),
  preferredVoice: z.string().max(255).nullable().optional(),
  preferredLanguage: z.string().min(2).max(20).optional(),
  recognitionSensitivity: z.number().int().min(1).max(10).optional(),
  speechEnabled: z.boolean().optional(),
  speechRate: z.number().min(0.5).max(2).optional(),
  speechPitch: z.number().min(0).max(2).optional(),
  showSkeleton: z.boolean().optional(),
  mirrorCamera: z.boolean().optional(),
  highContrast: z.boolean().optional(),
}).partial()

export async function getSettings(req, res) {
  const [rows] = await pool.execute(
    `SELECT theme, preferred_voice, preferred_language,
            recognition_sensitivity, speech_enabled,
            speech_rate, speech_pitch, show_skeleton,
            mirror_camera, high_contrast
     FROM user_settings WHERE user_id = ? LIMIT 1`,
    [req.user.id],
  )
  if (!rows.length) throw new HttpError(404, 'Settings not found')
  res.json({ settings: rows[0] })
}

export async function updateSettings(req, res) {
  const parsed = settingsSchema.safeParse(req.body)
  if (!parsed.success) throw new HttpError(400, 'Validation failed', parsed.error.flatten().fieldErrors)
  const data = parsed.data
  const voiceProvided = Object.prototype.hasOwnProperty.call(req.body, 'preferredVoice')
  const [result] = await pool.execute(
    `UPDATE user_settings SET
       theme = COALESCE(?, theme),
       preferred_voice = CASE WHEN ? THEN ? ELSE preferred_voice END,
       preferred_language = COALESCE(?, preferred_language),
       recognition_sensitivity = COALESCE(?, recognition_sensitivity),
       speech_enabled = COALESCE(?, speech_enabled),
       speech_rate = COALESCE(?, speech_rate),
       speech_pitch = COALESCE(?, speech_pitch),
       show_skeleton = COALESCE(?, show_skeleton),
       mirror_camera = COALESCE(?, mirror_camera),
       high_contrast = COALESCE(?, high_contrast)
     WHERE user_id = ?`,
    [data.theme ?? null, voiceProvided ? 1 : 0, data.preferredVoice ?? null,
     data.preferredLanguage ?? null, data.recognitionSensitivity ?? null,
     data.speechEnabled ?? null, data.speechRate ?? null,
     data.speechPitch ?? null, data.showSkeleton ?? null,
     data.mirrorCamera ?? null, data.highContrast ?? null, req.user.id],
  )
  if (!result.affectedRows) throw new HttpError(404, 'Settings not found')
  const [rows] = await pool.execute(
    `SELECT theme, preferred_voice, preferred_language,
            recognition_sensitivity, speech_enabled,
            speech_rate, speech_pitch, show_skeleton,
            mirror_camera, high_contrast
     FROM user_settings WHERE user_id = ?`,
    [req.user.id],
  )
  res.json({ settings: rows[0] })
}
