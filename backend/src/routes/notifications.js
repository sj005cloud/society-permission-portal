import { Router } from 'express'
import { query } from '../db.js'
import { requireAuth } from '../auth.js'
import { notFound, wrap } from '../util.js'

const r = Router()
r.use(requireAuth())

const out = (n) => ({
  id: n.id,
  type: n.type,
  title: n.title,
  body: n.body || '',
  permissionId: n.data?.permissionId || null,
  eventId: n.data?.eventId || null,
  societyId: n.data?.societyId || null,
  readAt: n.read_at ? n.read_at.toISOString() : null,
  createdAt: n.created_at.toISOString(),
})

// Own notifications only, newest first.
r.get('/', wrap(async (req, res) => {
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 50))
  const { rows } = await query('SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT $2', [req.user.id, limit])
  const unread = (await query('SELECT count(*)::int n FROM notifications WHERE user_id=$1 AND read_at IS NULL', [req.user.id])).rows[0].n
  res.json({ data: rows.map(out), unreadCount: unread })
}))

const markAll = wrap(async (req, res) => {
  const { rowCount } = await query('UPDATE notifications SET read_at=now() WHERE user_id=$1 AND read_at IS NULL', [req.user.id])
  res.json({ updated: rowCount })
})
r.patch('/read-all', markAll)
r.post('/read-all', markAll)

const markOne = wrap(async (req, res) => {
  const { rows } = await query(
    'UPDATE notifications SET read_at=COALESCE(read_at, now()) WHERE id::text=$1 AND user_id=$2 RETURNING *', [req.params.id, req.user.id])
  if (!rows[0]) throw notFound('Notification not found')
  res.json(out(rows[0]))
})
r.patch('/:id/read', markOne)
r.post('/:id/read', markOne)

export default r
