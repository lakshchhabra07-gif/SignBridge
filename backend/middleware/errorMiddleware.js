export function notFound(req, res) {
  res.status(404).json({ error: 'Route not found', path: req.originalUrl })
}

export function errorMiddleware(error, req, res, next) {
  if (res.headersSent) return next(error)

  if (error?.code === 'ER_DUP_ENTRY') {
    return res.status(409).type('application/json').json({
      error: 'A record with that value already exists.',
    })
  }

  const requestedStatus = Number(error.status || error.statusCode || 500)
  const status = Number.isInteger(requestedStatus) && requestedStatus >= 400 && requestedStatus <= 599
    ? requestedStatus
    : 500
  if (status >= 500) {
    const code = typeof error.code === 'string' && /^[A-Z0-9_]+$/.test(error.code)
      ? error.code
      : 'UNEXPECTED'
    console.error('[api] request failed', {
      method: req.method,
      path: req.path,
      status,
      code,
    })
  }

  const payload = {
    error: status >= 500 && status !== 503 ? 'Internal server error' : error.message,
  }
  if (error.details) payload.details = error.details
  res.status(status).type('application/json').json(payload)
}
