import { Router } from 'express';
import { supabase } from '../services/supabase.js';
import { wrap } from '../middleware/wrap.js';
import { validateStation, validateRemark } from '../middleware/validate.js';

const r = Router();
const COLS = '*, remarks(id, date, text, created_at)';
const fail = (error) => { if (error) throw new Error(error.message); };
const bad = (msg) => Object.assign(new Error(msg), { status: 400 });
const notFound = () => Object.assign(new Error('No station on this box.'), { status: 404 });

const shape = (s) => ({
  boxId: s.box_id, workstationNo: s.workstation_no, project: s.project ?? '',
  mac: s.mac ?? '', ip: s.ip ?? '', specs: s.specs ?? '', status: s.status ?? 'active', teamLeader: s.team_leader ?? '', client: s.client ?? '', updatedAt: s.updated_at,
  remarks: (s.remarks || []).sort((a, b) => a.date.localeCompare(b.date) || a.created_at.localeCompare(b.created_at)),
});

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

// Change team leader / client / status of many boxes at once.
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
  res.json(data.map(shape));
}));

r.put('/:boxId', validateStation, wrap(async (req, res) => {
  const { workstationNo, project, mac, ip, specs, status, teamLeader, client } = req.station;
  const { error } = await supabase.from('stations').upsert({
    box_id: req.params.boxId, workstation_no: workstationNo, project: project || null, mac, ip, specs, status, team_leader: teamLeader || null, client: client || null, updated_at: new Date().toISOString(),
  });
  fail(error);
  res.json(await getOne(req.params.boxId));
}));

r.delete('/:boxId', wrap(async (req, res) => {
  const { error } = await supabase.from('stations').delete().eq('box_id', req.params.boxId);
  fail(error);
  res.status(204).end();
}));

r.post('/:boxId/remarks', validateRemark, wrap(async (req, res) => {
  const { error } = await supabase.from('remarks').insert({ box_id: req.params.boxId, ...req.remark });
  if (error?.code === '23503') throw notFound();
  fail(error);
  res.status(201).json(await getOne(req.params.boxId));
}));

r.delete('/:boxId/remarks/:id', wrap(async (req, res) => {
  const { error } = await supabase.from('remarks').delete().eq('id', req.params.id).eq('box_id', req.params.boxId);
  fail(error);
  const s = await getOne(req.params.boxId);
  if (!s) throw notFound();
  res.json(s);
}));

export default r;
