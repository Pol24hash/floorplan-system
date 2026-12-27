import { Router } from 'express';
import { supabase } from '../services/supabase.js';
import { wrap } from '../middleware/wrap.js';
import { audit, auditMany } from '../services/audit.js';

const r = Router();
const bad = (msg, status = 400) => Object.assign(new Error(msg), { status });

r.get('/', wrap(async (_req, res) => {
  const { data, error } = await supabase.from('boxes').select('id, x, y').order('created_at');
  if (error) throw new Error(error.message);
  res.json(data);
}));

// Ids of original (Excel) boxes that were deleted.
r.get('/hidden', wrap(async (_req, res) => {
  const { data, error } = await supabase.from('hidden_boxes').select('id');
  if (error) throw new Error(error.message);
  res.json(data.map((h) => h.id));
}));

r.post('/', wrap(async (req, res) => {
  const id = String(req.body?.id ?? '').trim();
  const x = Number(req.body?.x), y = Number(req.body?.y);
  if (!id || id.length > 12) throw bad('Box number is required (max 12 characters).');
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw bad('Invalid position.');
  const { data, error } = await supabase.from('boxes').insert({ id, x, y }).select('id, x, y').single();
  if (error?.code === '23505') throw bad('That box number already exists.', 409);
  if (error) throw new Error(error.message);
  await audit(req, id, 'box added');
  res.status(201).json(data);
}));

// Delete many boxes at once (same rules as deleting one).
r.post('/bulk-delete', wrap(async (req, res) => {
  const ids = [...new Set((req.body?.ids || []).map(String))].slice(0, 500);
  if (!ids.length) throw bad('Select at least one box.');
  const { data: mine, error: e0 } = await supabase.from('boxes').select('id').in('id', ids);
  if (e0) throw new Error(e0.message);
  const own = mine.map((b) => b.id);
  const original = ids.filter((id) => !own.includes(id));
  let { error } = await supabase.from('stations').delete().in('box_id', ids);
  if (error) throw new Error(error.message);
  if (own.length) {
    ({ error } = await supabase.from('boxes').delete().in('id', own));
    if (error) throw new Error(error.message);
  }
  if (original.length) {
    ({ error } = await supabase.from('hidden_boxes').upsert(original.map((id) => ({ id }))));
    if (error) throw new Error(error.message);
  }
  await supabase.from('units').update({ box_id: null }).in('box_id', ids);
  await auditMany(req, ids, 'box deleted', 'bulk delete');
  res.status(204).end();
}));

// Removes an added box together with its station and remark logs. The original Excel boxes cannot be removed.
r.delete('/:id', wrap(async (req, res) => {
  const { data: box } = await supabase.from('boxes').select('id').eq('id', req.params.id).maybeSingle();
  let { error } = await supabase.from('stations').delete().eq('box_id', req.params.id);
  if (error) throw new Error(error.message);
  // an added box is removed for good; an original Excel box is hidden from the layout
  ({ error } = box
    ? await supabase.from('boxes').delete().eq('id', req.params.id)
    : await supabase.from('hidden_boxes').upsert({ id: req.params.id }));
  if (error) throw new Error(error.message);
  await supabase.from('units').update({ box_id: null }).eq('box_id', req.params.id); // its system unit goes back to stock
  await audit(req, req.params.id, 'box deleted');
  res.status(204).end();
}));

export default r;
