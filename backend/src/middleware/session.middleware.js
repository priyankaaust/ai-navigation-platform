
import pool from '../config/database.js'

const COOKIE_NAME = 'navpilot_session'

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const SESSION_DURATION_MS = 24 * 60 * 60 * 1000

/**
 * Resolves an existing anonymous session or creates
 * a new session when no valid session exists.
 */
export async function sessionMiddleware(req, res, next) {
  try {
    const sessionId = req.cookies?.[COOKIE_NAME]

    if (
      typeof sessionId === 'string' &&
      UUID_PATTERN.test(sessionId)
    ) {
      const existing = await pool.query(
        `SELECT id, expires_at
         FROM sessions
         WHERE id = $1
           AND expires_at > NOW()`,
        [sessionId]
      )

      if (existing.rowCount > 0) {
        req.sessionId = existing.rows[0].id
        return next()
      }
    }

    const result = await pool.query(
      `INSERT INTO sessions DEFAULT VALUES
       RETURNING id, expires_at`
    )

    const session = result.rows[0]

    res.cookie(COOKIE_NAME, session.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: SESSION_DURATION_MS,
      path: '/api'
    })

    req.sessionId = session.id

    return next()
  } catch (error) {
    return next(error)
  }
}