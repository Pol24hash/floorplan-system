import { Router } from 'express';
import { supabase } from '../services/supabase.js';
import { wrap } from '../middleware/wrap.js';

const r = Router();
const COLS = 'id, project, x, y, w, h';
const bad = (m) => Object.assign(new Error(m), { status: 400 });
const fail = (e) => { if (e) throw new Error(e.message); };

r.get('/', wrap(async (_req, res) => {
  const { data, error } = await supabase.from('zones').select(COLS).order('id');
  fail(error);
  res.json(data);
}));

r.post('/', wrap(async (req, res) => {
  const project = String(req.body?.project ?? '').trim();
  const [x, y, w, h] = ['x', 'y', 'w', 'h'].map((k) => Number(req.body?.[k]));
  if (!project) throw bad('Choose a project.');
  if (![x, y, w, h].every(Number.isFinite) || w < 10 || h < 10) throw bad('The area is too small.');
  const { data, error } = await supabase.from('zones').insert({ project, x, y, w, h }).select(COLS).single();
  fail(error);
  res.status(201).json(data);
}));

r.put('/:id', wrap(async (req, res) => {
  const project = String(req.body?.project ?? '').trim();
  if (!project) throw bad('Choose a project.');
  const { data, error } = await supabase.from('zones').update({ project }).eq('id', req.params.id).select(COLS).single();
  fail(error);
  res.json(data);
}));

r.delete('/:id', wrap(async (req, res) => {
  const { error } = await supabase.from('zones').delete().eq('id', req.params.id);
  fail(error);
  res.status(204).end();
}));

export default r;
