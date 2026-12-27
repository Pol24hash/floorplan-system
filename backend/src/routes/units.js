import { Router } from 'express';
import { supabase } from '../services/supabase.js';
import { wrap } from '../middleware/wrap.js';
import { auditMany } from '../services/audit.js';

const r = Router();
const COLS = 'id, serial_no, brand, specs, box_id, created_at';
const bad = (m, status = 400) => Object.assign(new Error(m), { status });
const text = (v) => String(v ?? '').trim();
const serialOf = (v) => text(v).toUpperCase();
const shape = (u) => ({ id: u.id, serialNo: u.serial_no, brand: u.brand ?? '', specs: u.specs ?? '', boxId: u.box_id ?? null, createdAt: u.created_at });

function check(error) {
  if (error?.code === '23505') throw bad(/box/.test(error.message) ? 'That workstation already has a system unit.' : 'That serial number already exists.', 409);
  if (error) throw new Error(`${error.message} (run supabase/units.sql in the Supabase SQL Editor)`);
}

r.get('/', wrap(async (_req, res) => {
  const { data, error } = await supabase.from('units').select(COLS).order('serial_no');
  check(error);
  res.json(data.map(shape));
}));

// Add one or many units (one serial number per entry).
r.post('/', wrap(async (req, res) => {
  const serials = [...new Set((req.body?.serials || []).map(serialOf).filter(Boolean))].slice(0, 500);
  if (!serials.length) throw bad('Enter at least one serial number.');
  const boxId = text(req.body?.boxId) || null;
  if (boxId && serials.length > 1) throw bad('Pick a workstation only when adding one serial number.');
  const { data: have, error: e0 } = await supabase.from('units').select('serial_no').in('serial_no', serials);
  check(e0);
  if (have.length) throw bad(`Already in the list: ${have.map((h) => h.serial_no).join(', ')}`, 409);
  const rows = serials.map((s) => ({ serial_no: s, brand: text(req.body?.brand) || null, specs: text(req.body?.specs) || null, box_id: boxId }));
  const { data, error } = await supabase.from('units').insert(rows).select(COLS);
  check(error);
  await auditMany(req, [boxId], boxId ? 'system unit deployed' : 'system unit added', serials.join(', '));
  res.status(201).json(data.map(shape));
}));

r.put('/:id', wrap(async (req, res) => {
  const b = req.body || {};
  const patch = { updated_at: new Date().toISOString() };
  if ('serialNo' in b) { patch.serial_no = serialOf(b.serialNo); if (!patch.serial_no) throw bad('Serial number is required.'); }
  if ('brand' in b) patch.brand = text(b.brand) || null;
  if ('specs' in b) patch.specs = text(b.specs) || null;
  if ('boxId' in b) patch.box_id = text(b.boxId) || null;
  const { data: before } = await supabase.from('units').select(COLS).eq('id', req.params.id).maybeSingle();
  if (!before) throw bad('Unit not found.', 404);
  const { data, error } = await supabase.from('units').update(patch).eq('id', req.params.id).select(COLS).single();
  check(error);
  if (before.box_id !== data.box_id) {
    if (before.box_id) await auditMany(req, [before.box_id], 'system unit removed', data.serial_no);
    if (data.box_id) await auditMany(req, [data.box_id], 'system unit deployed', `${data.brand || ''} ${data.serial_no}`.trim());
  }
  res.json(shape(data));
}));

r.delete('/:id', wrap(async (req, res) => {
  const { data: before } = await supabase.from('units').select(COLS).eq('id', req.params.id).maybeSingle();
  const { error } = await supabase.from('units').delete().eq('id', req.params.id);
  check(error);
  if (before) await auditMany(req, [before.box_id ?? null], 'system unit deleted', before.serial_no);
  res.status(204).end();
}));

export default r;
