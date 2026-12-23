import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import pool from './config/database.js'
import navigationRoutes from './routes/navigation.routes.js'
import { errorHandler } from './middleware/error-handler.js'
import aiRoutes from './routes/ai.routes.js'
import cookieParser from 'cookie-parser'
import { sessionMiddleware } from './middleware/session.middleware.js'
import tripRoutes from './routes/trip.routes.js'

const app = express()
const PORT = Number(process.env.PORT || 5000)

app.use(helmet())

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}))

app.use(express.json({ limit: '100kb' }))
app.use(cookieParser())

app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false
}))

app.get('/', (req, res) => {
  res.json({
    application: 'NavPilot AI',
    message: 'Backend server is running',
    version: '1.0.0'
  })
})

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1')

    res.json({
      status: 'healthy',
      server: 'running',
      database: 'connected',
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Database health check failed:', error.code)

    res.status(503).json({
      status: 'unhealthy',
      server: 'running',
      database: 'disconnected'
    })
  }
})

/**
 * Registers navigation REST API endpoints.
 */
app.use('/api/navigation', navigationRoutes)

app.use('/api/ai', aiRoutes)

app.get('/api/session', sessionMiddleware, (req, res) => {
  res.set('Cache-Control', 'no-store')

  res.json({
    status: 'success',
    message: 'Anonymous session is active'
  })
})

app.use('/api/trips', tripRoutes)

app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found'
  })
})

/**
 * Handles errors forwarded by application middleware
 * and asynchronous route handlers.
 */
app.use(errorHandler)

app.listen(PORT, '127.0.0.1', () => {
  console.log(`NavPilot AI backend running on http://localhost:${PORT}`)
})
