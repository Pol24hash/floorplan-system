import { Router } from 'express';
import { supabase } from '../services/supabase.js';
import { wrap } from '../middleware/wrap.js';

const r = Router();
const KINDS = ['team_leader', 'client', 'brand', 'spec'];
const kindOf = (req) => {
  if (!KINDS.includes(req.params.kind)) throw Object.assign(new Error('Unknown option type.'), { status: 404 });
  return req.params.kind;
};

async function names(kind) {
  const { data, error } = await supabase.from('options').select('name').eq('kind', kind).order('name');
  if (error) throw new Error(error.message);
  return data.map((o) => o.name);
}

r.get('/:kind', wrap(async (req, res) => res.json(await names(kindOf(req)))));

r.post('/:kind', wrap(async (req, res) => {
  const kind = kindOf(req);
  const name = String(req.body?.name ?? '').trim();
  if (!name) throw Object.assign(new Error('Name is required.'), { status: 400 });
  const list = await names(kind);
  if (!list.some((n) => n.toLowerCase() === name.toLowerCase())) {
    const { error } = await supabase.from('options').insert({ kind, name });
    if (error) throw new Error(error.message);
    list.push(name);
    list.sort((a, b) => a.localeCompare(b));
  }
  res.status(201).json(list);
}));

export default r;
