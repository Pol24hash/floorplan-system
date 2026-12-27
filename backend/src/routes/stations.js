import { Router } from 'express';
import { supabase } from '../services/supabase.js';
import { wrap } from '../middleware/wrap.js';
import { validateStation, validateRemark } from '../middleware/validate.js';
import { COLS, MAP, shape } from '../services/stationShape.js';
import { audit, auditMany, describe } from '../services/audit.js';
import { syncUnit } from '../services/unitSync.js';

const r = Router();
const fail = (error) => { if (error) throw new Error(error.message); };
const bad = (msg) => Object.assign(new Error(msg), { status: 400 });
const notFound = () => Object.assign(new Error('No station on this box.'), { status: 404 });

async function getOne(boxId) {
  const { data, error } = await supabase.from('stations').select(COLS).eq('box_id', boxId).maybeSingle();
  fail(error);
  return data && shape(data);
}

r.get('/', wrap(async (_req, res) => {
  const { data, error } = await supabase.from('stations').select(COLS);
  fail(error);
  res.json(Object.fromEntries(data.map((s) => [s.box_id, shape(s)])));
}));

// Change project / team leader / client / status of many boxes at once.
r.post('/bulk', wrap(async (req, res) => {
  const ids = [...new Set((req.body?.ids || []).map(String))].slice(0, 500);
  const c = req.body?.changes || {};
  if (!ids.length) throw bad('Select at least one box.');
  const patch = { updated_at: new Date().toISOString() };
  if ('teamLeader' in c) patch.team_leader = String(c.teamLeader ?? '').trim() || null;
  if ('client' in c) patch.client = String(c.client ?? '').trim() || null;
  if ('project' in c) patch.project = String(c.project ?? '').trim() || null;
  if ('status' in c) {
    if (!['active', 'unused', 'dead'].includes(c.status)) throw bad('Invalid status.');
    patch.status = c.status;
  }
  if (Object.keys(patch).length === 1) throw bad('Nothing to change.');

  const { data: have, error: e1 } = await supabase.from('stations').select('box_id').in('box_id', ids);
  fail(e1);
  const haveIds = have.map((s) => s.box_id);
  if (haveIds.length) {
    const { error } = await supabase.from('stations').update(patch).in('box_id', haveIds);
    fail(error);
  }
  // "Not used" / "Dead port" also works on empty boxes: a station record is created for them.
  if (patch.status && patch.status !== 'active') {
    const missing = ids.filter((id) => !haveIds.includes(id));
    if (missing.length) {
      const { error } = await supabase.from('stations').insert(missing.map((id) => ({ box_id: id, workstation_no: id, status: patch.status })));
      fail(error);
    }
  }
  const { data, error } = await supabase.from('stations').select(COLS).in('box_id', ids);
  fail(error);
  const labels = { teamLeader: 'Team leader', client: 'Client', project: 'Project', status: 'Status' };
  const what = Object.keys(labels).filter((k) => k in c).map((k) => `${labels[k]} → ${c[k] || '—'}`).join('; ');
  await auditMany(req, data.map((s) => s.box_id), 'bulk edit', what);
  res.json(data.map(shape));
}));

r.put('/:boxId', validateStation, wrap(async (req, res) => {
  const boxId = req.params.boxId;
  const before = await getOne(boxId);
  const row = {
    box_id: boxId, updated_at: new Date().toISOString(),
    ...Object.fromEntries(Object.entries(MAP).map(([k, col]) => [col, req.station[k] || null])),
  };
  const { error } = await supabase.from('stations').upsert(row);
  fail(error);
  const after = await getOne(boxId);
  const diff = before ? describe(before, after) : '';
  if (!before) await audit(req, boxId, 'station created', `Workstation ${after.workstationNo}`);
  else if (diff) await audit(req, boxId, 'edited', diff);
  await syncUnit(before, after); // MAC + serial number appear in the system units list
  res.json(after);
}));

r.delete('/:boxId', wrap(async (req, res) => {
  const before = await getOne(req.params.boxId);
  const { error } = await supabase.from('stations').delete().eq('box_id', req.params.boxId);
  fail(error);
  if (before) await audit(req, req.params.boxId, 'station deleted', `Workstation ${before.workstationNo}`);
  res.status(204).end();
}));

r.post('/:boxId/remarks', validateRemark, wrap(async (req, res) => {
  const { error } = await supabase.from('remarks').insert({ box_id: req.params.boxId, ...req.remark, author: req.user?.username ?? null });
  if (error?.code === '23503') throw notFound();
  fail(error);
  await audit(req, req.params.boxId, 'remark added', `[${req.remark.category}] ${req.remark.text.slice(0, 140)}`);
  res.status(201).json(await getOne(req.params.boxId));
}));

// Open / close a follow-up.
r.put('/:boxId/remarks/:id', wrap(async (req, res) => {
  const status = req.body?.status;
  if (!['open', 'closed'].includes(status)) throw bad('Invalid status.');
  const { error } = await supabase.from('remarks').update({ status }).eq('id', req.params.id).eq('box_id', req.params.boxId);
  fail(error);
  await audit(req, req.params.boxId, status === 'open' ? 'follow-up reopened' : 'follow-up closed');
  const s = await getOne(req.params.boxId);
  if (!s) throw notFound();
  res.json(s);
}));

r.delete('/:boxId/remarks/:id', wrap(async (req, res) => {
  const { error } = await supabase.from('remarks').delete().eq('id', req.params.id).eq('box_id', req.params.boxId);
  fail(error);
  await audit(req, req.params.boxId, 'remark deleted');
  const s = await getOne(req.params.boxId);
  if (!s) throw notFound();
  res.json(s);
}));

export default r;
