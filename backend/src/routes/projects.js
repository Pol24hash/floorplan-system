import { Router } from 'express';
import { supabase } from '../services/supabase.js';
import { wrap } from '../middleware/wrap.js';

const r = Router();

async function names() {
  const { data, error } = await supabase.from('projects').select('name').order('name');
  if (error) throw new Error(error.message);
  return data.map((p) => p.name);
}

r.get('/', wrap(async (_req, res) => res.json(await names())));

r.post('/', wrap(async (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  if (!name) throw Object.assign(new Error('Project name is required.'), { status: 400 });
  const list = await names();
  if (!list.some((p) => p.toLowerCase() === name.toLowerCase())) {
    const { error } = await supabase.from('projects').insert({ name });
    if (error) throw new Error(error.message);
    list.push(name);
    list.sort((a, b) => a.localeCompare(b));
  }
  res.status(201).json(list);
}));

export default r;
