import jwt from 'jsonwebtoken';

const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production';
if (isProd && !process.env.JWT_SECRET) {
  console.warn('[SECURITY] JWT_SECRET is not set in production; set JWT_SECRET in your Vercel Environment Variables.');
}

export const JWT_SECRET = process.env.JWT_SECRET || 'smart-campus-dev-secret-change-in-prod';

export function signToken(user, meta = null) {
  const payload = { user_id: user.user_id, email: user.email, role: user.role, name: user.name };
  if (meta) payload.meta = meta;
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Authentication token required' });
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Access denied. Required role: ${roles.join(' or ')}` });
    }
    next();
  };
}
