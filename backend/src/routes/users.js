import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { supabase } from '../services/supabase.js';
import { wrap } from '../middleware/wrap.js';
import { requireAdmin } from '../middleware/auth.js';

const r = Router();
r.use(requireAdmin);
const err = (status, msg) => Object.assign(new Error(msg), { status });
const ROLES = ['admin', 'editor', 'viewer'];
const pub = (u) => ({ id: u.id, username: u.username, role: u.role, createdAt: u.created_at });
const adminCount = async () => (await supabase.from('app_users').select('id', { count: 'exact', head: true }).eq('role', 'admin')).count ?? 0;
const getUser = async (id) => (await supabase.from('app_users').select('*').eq('id', id).maybeSingle()).data;

r.get('/', wrap(async (_req, res) => {
  const { data, error } = await supabase.from('app_users').select('*').order('username');
  if (error) throw new Error(error.message);
  res.json(data.map(pub));
}));

r.post('/', wrap(async (req, res) => {
  const username = String(req.body?.username ?? '').trim().toLowerCase(), password = String(req.body?.password ?? ''), role = req.body?.role;
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) throw err(400, 'Username: 3-30 letters, numbers, dot, dash or underscore.');
  if (password.length < 8) throw err(400, 'Password must be at least 8 characters.');
  if (!ROLES.includes(role)) throw err(400, 'Choose a role.');
  const { data, error } = await supabase.from('app_users').insert({ username, password_hash: await bcrypt.hash(password, 10), role }).select('*').single();
  if (error?.code === '23505') throw err(409, 'That username is taken.');
  if (error) throw new Error(error.message);
  res.status(201).json(pub(data));
}));

r.put('/:id', wrap(async (req, res) => {
  const u = await getUser(req.params.id);
  if (!u) throw err(404, 'User not found.');
  const patch = {};
  if (req.body?.role !== undefined) {
    if (!ROLES.includes(req.body.role)) throw err(400, 'Invalid role.');
    if (u.role === 'admin' && req.body.role !== 'admin' && (await adminCount()) <= 1) throw err(400, 'Keep at least one admin.');
    patch.role = req.body.role;
  }
  if (req.body?.password !== undefined) {
    if (String(req.body.password).length < 8) throw err(400, 'Password must be at least 8 characters.');
    patch.password_hash = await bcrypt.hash(String(req.body.password), 10);
  }
  if (!Object.keys(patch).length) throw err(400, 'Nothing to change.');
  const { data, error } = await supabase.from('app_users').update(patch).eq('id', u.id).select('*').single();
  if (error) throw new Error(error.message);
  res.json(pub(data));
}));

r.delete('/:id', wrap(async (req, res) => {
  const u = await getUser(req.params.id);
  if (!u) throw err(404, 'User not found.');
  if (u.id === req.user.id) throw err(400, 'You cannot delete your own account.');
  if (u.role === 'admin' && (await adminCount()) <= 1) throw err(400, 'Keep at least one admin.');
  const { error } = await supabase.from('app_users').delete().eq('id', u.id);
  if (error) throw new Error(error.message);
  res.status(204).end();
}));

export default r;
