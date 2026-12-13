import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import mysql from 'mysql2/promise'
import dotenv from 'dotenv'
dotenv.config({ path: new URL('../../.env', import.meta.url) })

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootPassword = process.env.DB_PASSWORD || ''
const migrationFiles = [
  '001_initial_schema.sql',
  '002_static_recognition_metadata.sql',
  '003_password_reset_tokens.sql',
  '004_user_settings_preferences.sql',
  '005_gesture_visual_assets.sql',
  '006_gesture_vocabulary.sql',
]

async function migrate() {
  const requestedMigration = process.argv[2]
  if (requestedMigration && !migrationFiles.includes(requestedMigration)) {
    throw new Error(`Unknown migration: ${requestedMigration}`)
  }

  const server = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: rootPassword,
    multipleStatements: true,
  })

  await server.query(
    'CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci',
    [process.env.DB_NAME || 'signbridge_app_db'],
  )
  await server.query('USE ??', [process.env.DB_NAME || 'signbridge_app_db'])

  for (const migrationFile of requestedMigration ? [requestedMigration] : migrationFiles) {
    const migrationPath = path.join(__dirname, migrationFile)
    const sql = await fs.readFile(migrationPath, 'utf8')
    await server.query(sql)
  }
  await server.end()
  console.log(`Migrated database ${process.env.DB_NAME || 'signbridge_app_db'} successfully.`)
}

migrate().catch((error) => {
  console.error('Migration failed:', error.message)
  process.exit(1)
})
