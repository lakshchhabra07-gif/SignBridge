import dotenv from 'dotenv'
dotenv.config({ path: new URL('../.env', import.meta.url) })
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { verifyDatabaseConnection } from './config/db.js'
import { notFound, errorMiddleware } from './middleware/errorMiddleware.js'
import authRoutes from './routes/authRoutes.js'
import gestureRoutes from './routes/gestureRoutes.js'
import historyRoutes from './routes/historyRoutes.js'
import phraseRoutes from './routes/phraseRoutes.js'
import conversationRoutes from './routes/conversationRoutes.js'
import dashboardRoutes from './routes/dashboardRoutes.js'
import settingsRoutes from './routes/settingsRoutes.js'
import { csrfProtection, issueCsrfToken } from './middleware/csrfMiddleware.js'

const app = express()
const port = Number(process.env.PORT || 5000)
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())

app.use(helmet())
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
      callback(new Error('Origin is not allowed by CORS'))
    },
    credentials: true,
  }),
)
app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())
app.use(csrfProtection(allowedOrigins))

app.get('/api/auth/csrf', issueCsrfToken)

app.get('/api/health', async (req, res, next) => {
  try {
    const database = await verifyDatabaseConnection()
    res.json({ status: 'ok', database })
  } catch (error) {
    next(error)
  }
})

app.use('/api/auth', authRoutes)
app.use('/api/gestures', gestureRoutes)
app.use('/api/history', historyRoutes)
app.use('/api/phrases', phraseRoutes)
app.use('/api/conversations', conversationRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/settings', settingsRoutes)

app.use(notFound)
app.use(errorMiddleware)

app.listen(port, async () => {
  console.log(`SignBridge API listening on http://localhost:${port}`)
  try {
    const database = await verifyDatabaseConnection()
    console.log(`MySQL connection verified: ${database}`)
  } catch (error) {
    console.error(`MySQL unavailable: ${error.message}`)
  }
})
