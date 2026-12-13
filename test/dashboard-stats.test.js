import assert from 'node:assert/strict'
import { getStats } from '../backend/controllers/dashboardController.js'
import { pool } from '../backend/config/db.js'

const originalExecute = pool.execute
const queries = []
let responseBody

pool.execute = async (query) => {
  const sql = String(query).replace(/\s+/g, ' ')
  queries.push(sql)

  if (sql.includes('AS totalTranslations')) {
    return [[{
      totalTranslations: 8,
      sessionsCount: 3,
      totalTimeMs: 120000,
      lastActive: '2026-12-13 12:00:00',
    }]]
  }
  if (sql.includes('AS name')) return [[{ name: 'Hello', count: 4 }]]
  if (sql.includes('AS source')) {
    return [[
      { source: 'sign', count: 4 },
      { source: 'text', count: 2 },
      { source: 'voice', count: 2 },
    ]]
  }
  if (sql.includes('AS day')) return [[{ day: '2026-12-13', count: 8 }]]
  if (sql.includes('SELECT history_id, translated_text')) return [[]]
  if (sql.includes('SELECT p.practice_count')) return [[]]
  throw new Error(`Unexpected dashboard query: ${sql}`)
}

try {
  await getStats(
    { user: { id: 42 } },
    { json(body) { responseBody = body } },
  )

  assert.equal(responseBody.stats.totalTranslations, 8)
  assert.deepEqual(responseBody.stats.topGestures, [{ name: 'Hello', count: 4 }])
  assert.deepEqual(responseBody.stats.sourceCounts, [
    { source: 'sign', count: 4 },
    { source: 'text', count: 2 },
    { source: 'voice', count: 2 },
  ])
  assert.equal(responseBody.stats.sourceCounts.reduce((sum, item) => sum + item.count, 0), 8)
  assert.deepEqual(responseBody.stats.activityByDay, [{ day: '2026-12-13', count: 8 }])
  assert.match(queries[1], /h\.gesture_id IS NOT NULL/)
  assert.match(queries[2], /GROUP BY translation_type/)
  assert.match(queries[3], /INTERVAL 29 DAY/)
  assert.match(queries[3], /GROUP BY DATE_FORMAT\(created_at, '%Y-%m-%d'\)/)
  assert.ok(queries.every((query) => query.includes('user_id = ?')))
} finally {
  pool.execute = originalExecute
  await pool.end()
}

console.log('Dashboard stats checks passed: user-scoped aggregate metrics and chart series')
