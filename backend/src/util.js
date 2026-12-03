import { ZodError } from 'zod'

export class HttpError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}
export const badRequest = (m, code = 'BAD_REQUEST') => new HttpError(400, code, m)
export const unauthorized = (m = 'Authentication required') => new HttpError(401, 'UNAUTHORIZED', m)
export const forbidden = (m = 'Insufficient permissions') => new HttpError(403, 'FORBIDDEN', m)
export const notFound = (m = 'Not found') => new HttpError(404, 'NOT_FOUND', m)
export const conflict = (m, code = 'CONFLICT') => new HttpError(409, code, m)

export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

export function parse(schema, data) {
  try {
    return schema.parse(data)
  } catch (e) {
    if (e instanceof ZodError) {
      const msg = e.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ')
      throw badRequest(msg, 'VALIDATION_ERROR')
    }
    throw e
  }
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ code: err.code, message: err.message, error: err.message })
  }
  if (err?.code === '22P02' || err?.code === '22007' || err?.code === '22008') {
    return res.status(400).json({ code: 'BAD_REQUEST', message: 'Invalid value supplied', error: 'Invalid value supplied' })
  }
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ code: 'FILE_TOO_LARGE', message: 'File too large (max 10MB)', error: 'File too large (max 10MB)' })
  }
  console.error(err)
  res.status(500).json({ code: 'INTERNAL', message: 'Internal server error', error: 'Internal server error' })
}

export const pageParams = (q) => {
  const page = Math.max(1, parseInt(q.page) || 1)
  const limit = Math.min(100, Math.max(1, parseInt(q.limit) || 20))
  return { page, limit, offset: (page - 1) * limit }
}
