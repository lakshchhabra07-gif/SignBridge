import { pool } from '../config/db.js'

export async function getStats(req, res) {
  const [[totals]] = await pool.execute(
    `SELECT
       (SELECT COUNT(*) FROM translation_history WHERE user_id = ?) AS totalTranslations,
       (SELECT COUNT(*) FROM translation_sessions WHERE user_id = ?) AS sessionsCount,
       (SELECT COALESCE(SUM(total_duration),0) FROM translation_sessions WHERE user_id = ?) AS totalTimeMs,
       (SELECT MAX(created_at) FROM translation_history WHERE user_id = ?) AS lastActive`,
    [req.user.id, req.user.id, req.user.id, req.user.id],
  )
  const [topGestures] = await pool.execute(
    `SELECT g.gesture_name AS name, COUNT(*) AS count
     FROM translation_history h
     JOIN gestures g ON g.gesture_id = h.gesture_id
     WHERE h.user_id = ? AND h.gesture_id IS NOT NULL
     GROUP BY g.gesture_id, g.gesture_name
     ORDER BY count DESC LIMIT 8`,
    [req.user.id],
  )
  const [sourceCounts] = await pool.execute(
    `SELECT translation_type AS source, COUNT(*) AS count
     FROM translation_history
     WHERE user_id = ?
     GROUP BY translation_type`,
    [req.user.id],
  )
  const [activityByDay] = await pool.execute(
    `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day, COUNT(*) AS count
     FROM translation_history
     WHERE user_id = ?
       AND created_at >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)
     GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
     ORDER BY day`,
    [req.user.id],
  )
  const [recent] = await pool.execute(
    `SELECT history_id, translated_text, translation_type, confidence, created_at
     FROM translation_history WHERE user_id = ?
     ORDER BY created_at DESC LIMIT 10`,
    [req.user.id],
  )
  const [progress] = await pool.execute(
    `SELECT p.practice_count, p.correct_count, p.mastery_level,
            p.last_practiced_at, g.gesture_name
     FROM user_gesture_progress p
     JOIN gestures g ON g.gesture_id = p.gesture_id
     WHERE p.user_id = ?
     ORDER BY p.last_practiced_at DESC LIMIT 20`,
    [req.user.id],
  )
  res.json({
    stats: {
      ...totals,
      topGestures,
      sourceCounts,
      activityByDay,
      recentActivity: recent,
      learningProgress: progress,
    },
  })
}
