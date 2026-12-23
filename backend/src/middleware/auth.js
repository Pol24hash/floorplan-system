import jwt from 'jsonwebtoken';
import { supabase } from '../services/supabase.js';

const secret = () => process.env.JWT_SECRET || process.env.SUPABASE_SERVICE_KEY;
export const signToken = (u) => jwt.sign({ id: u.id, username: u.username, role: u.role }, secret(), { expiresIn: '12h' });

// Must be logged in (valid token).
export function requireAuth(req, res, next) {
  const m = /^Bearer (.+)$/.exec(req.get('authorization') || '');
  try { req.user = jwt.verify(m?.[1] ?? '', secret()); } catch { return res.status(401).json({ error: 'Please log in.' }); }
  next();
}

// Changes (anything but GET) need an editor or admin account that still exists.
export async function writeGuard(req, res, next) {
  if (req.method === 'GET') return next();
  try {
    const { data } = await supabase.from('app_users').select('role').eq('id', req.user.id).maybeSingle();
    if (!data) return res.status(401).json({ error: 'Your account no longer exists. Please log in again.' });
    req.user.role = data.role;
    if (data.role === 'viewer') return res.status(403).json({ error: 'Your account is view-only.' });
    next();
  } catch (e) { next(e); }
}

export const requireAdmin = (req, res, next) => (req.user.role === 'admin' ? next() : res.status(403).json({ error: 'Admins only.' }));
