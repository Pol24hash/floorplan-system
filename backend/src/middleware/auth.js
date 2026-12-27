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

// Names of who edited things (history "username", remark "author") are for admins only.
const hide = (v) => {
  if (Array.isArray(v)) return v.map(hide);
  if (v && typeof v === 'object') {
    const o = {};
    for (const [k, val] of Object.entries(v)) {
      if (k === 'author' || (k === 'username' && 'action' in v)) continue;
      o[k] = hide(val);
    }
    return o;
  }
  return v;
};

export async function hideNames(req, res, next) {
  try {
    let admin = req.user.role === 'admin';
    if (admin) { // the token can be old, so confirm the role with the database
      const { data } = await supabase.from('app_users').select('role').eq('id', req.user.id).maybeSingle();
      req.user.role = data?.role ?? 'viewer';
      admin = req.user.role === 'admin';
    }
    if (!admin) {
      const json = res.json.bind(res);
      res.json = (body) => json(hide(body));
    }
    next();
  } catch (e) { next(e); }
}
