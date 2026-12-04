import express from 'express'
import cors from 'cors'
import { config } from './config.js'
import { query } from './db.js'
import { errorHandler, notFound } from './util.js'
import authRoutes, { profile as profileRoutes } from './routes/auth.js'
import notificationRoutes from './routes/notifications.js'
import societyRoutes from './routes/societies.js'
import permissionRoutes from './routes/permissions.js'
import eventRoutes from './routes/events.js'
import adminRoutes from './routes/admin.js'
import { files, objections, rooms } from './routes/misc.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', 1)

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin || config.corsOrigins.length === 0 || config.corsOrigins.includes(origin.replace(/\/$/, ''))) return cb(null, true)
        cb(null, false)
      },
      credentials: true,
    }),
  )
  app.use(express.json({ limit: '1mb' }))

  app.get('/', (_req, res) => res.json({ name: 'Society Permission Portal API', status: 'ok' }))
  app.get('/health', async (_req, res) => {
    try { await query('SELECT 1'); res.json({ status: 'ok' }) } catch { res.status(503).json({ status: 'db_unavailable' }) }
  })

  // Event logos are public (they are shown in plain <img>/CSS backgrounds that cannot send auth headers)
  app.get('/public/logos/:id', async (req, res, next) => {
    try {
      const { rows } = await query(
        `SELECT f.mime, f.data FROM files f WHERE f.id::text = $1 AND f.mime LIKE 'image/%' AND EXISTS (SELECT 1 FROM events e WHERE e.logo_file_id = f.id)`,
        [req.params.id])
      if (!rows[0]) return next(notFound('Logo not found'))
      res.setHeader('Content-Type', rows[0].mime)
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Cache-Control', 'public, max-age=3600')
      res.send(rows[0].data)
    } catch (e) { next(e) }
  })

  // Profile photos are public for the same reason as logos; only files set as someone's avatar are served.
  app.get('/public/avatars/:id', async (req, res, next) => {
    try {
      const { rows } = await query(
        `SELECT f.mime, f.data FROM files f WHERE f.id::text = $1 AND f.mime LIKE 'image/%'
           AND EXISTS (SELECT 1 FROM users u WHERE u.avatar = '/public/avatars/' || f.id::text)`,
        [req.params.id])
      if (!rows[0]) return next(notFound('Photo not found'))
      res.setHeader('Content-Type', rows[0].mime)
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Cache-Control', 'public, max-age=300')
      res.send(rows[0].data)
    } catch (e) { next(e) }
  })

  app.use('/auth', authRoutes)
  app.use('/profile', profileRoutes)
  app.use('/notifications', notificationRoutes)
  app.use('/societies', societyRoutes)
  app.use('/permissions', permissionRoutes)
  app.use('/events', eventRoutes)
  app.use('/files', files)
  app.use('/admin', adminRoutes)
  app.use('/', objections)
  app.use('/', rooms)

  app.use((_req, _res, next) => next(notFound('Route not found')))
  app.use(errorHandler)
  return app
}
