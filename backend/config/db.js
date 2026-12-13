import dotenv from 'dotenv'
dotenv.config({ path: new URL('../../.env', import.meta.url) })
import mysql from 'mysql2/promise'

export const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'signbridge_app_db',
  allowPublicKeyRetrieval:
    process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
}

export const pool = mysql.createPool(dbConfig)

export async function verifyDatabaseConnection() {
  const connection = await pool.getConnection()
  try {
    await connection.ping()
    const [rows] = await connection.query('SELECT DATABASE() AS databaseName')
    return rows[0].databaseName
  } finally {
    connection.release()
  }
}
