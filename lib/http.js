// Small helper for the Vercel functions in /api.
export function reply(res, status, body) { res.setHeader('Cache-Control', 'no-store'); res.status(status).json(body); }
