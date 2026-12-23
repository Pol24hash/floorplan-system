import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { supabase } from '../services/supabase.js';
import { wrap } from '../middleware/wrap.js';
import { requireAuth, signToken } from '../middleware/auth.js';

const r = Router();
const err = (status, msg) => Object.assign(new Error(msg), { status });
const text = (v) => String(v ?? '').trim();
const pub = (u) => ({ id: u.id, username: u.username, role: u.role });

async function userCount() {
  const { count, error } = await supabase.from('app_users').select('id', { count: 'exact', head: true });
  if (error) throw new Error(`${error.message} (run supabase/v2.sql in the Supabase SQL Editor)`);
  return count ?? 0;
}

// Tells the login screen whether any account exists yet.
r.get('/status', wrap(async (_req, res) => res.json({ hasUsers: (await userCount()) > 0 })));

r.post('/login', wrap(async (req, res) => {
  const username = text(req.body?.username).toLowerCase();
  const { data: u, error } = await supabase.from('app_users').select('*').eq('username', username).maybeSingle();
  if (error) throw new Error(error.message);
  if (!u || !(await bcrypt.compare(String(req.body?.password ?? ''), u.password_hash))) throw err(401, 'Wrong username or password.');
  res.json({ token: signToken(u), user: pub(u) });
}));

// Creates the very first account (admin). Needs the ACCESS_CODE of the server as the setup code.
r.post('/setup', wrap(async (req, res) => {
  if ((await userCount()) > 0) throw err(403, 'Setup is already done. Please log in.');
  const need = process.env.ACCESS_CODE;
  if (need && req.body?.code !== need) throw err(403, 'Wrong setup code.');
  const username = text(req.body?.username).toLowerCase(), password = String(req.body?.password ?? '');
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) throw err(400, 'Username: 3-30 letters, numbers, dot, dash or underscore.');
  if (password.length < 8) throw err(400, 'Password must be at least 8 characters.');
  const { data, error } = await supabase.from('app_users').insert({ username, password_hash: await bcrypt.hash(password, 10), role: 'admin' }).select('*').single();
  if (error) throw new Error(error.message);
  res.status(201).json({ token: signToken(data), user: pub(data) });
}));

r.post('/password', requireAuth, wrap(async (req, res) => {
  const { data: u } = await supabase.from('app_users').select('*').eq('id', req.user.id).maybeSingle();
  if (!u || !(await bcrypt.compare(String(req.body?.current ?? ''), u.password_hash))) throw err(400, 'Current password is wrong.');
  const next = String(req.body?.next ?? '');
  if (next.length < 8) throw err(400, 'New password must be at least 8 characters.');
  const { error } = await supabase.from('app_users').update({ password_hash: await bcrypt.hash(next, 10) }).eq('id', u.id);
  if (error) throw new Error(error.message);
  res.status(204).end();
}));

export default r;
