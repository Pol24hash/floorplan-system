import { Router } from 'express';
import { supabase } from '../services/supabase.js';
import { wrap } from '../middleware/wrap.js';
import { auditMany } from '../services/audit.js';

const r = Router();
const COLS = 'id, serial_no, mac, brand, specs, auto, created_at';
const MAC_IN_TEXT = /([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}/;
const MAC_FULL = /^([0-9A-F]{2}:){5}[0-9A-F]{2}$/;
const bad = (m, status = 400) => Object.assign(new Error(m), { status });
const text = (v) => String(v ?? '').trim();
const serialOf = (v) => text(v).toUpperCase();
const normMac = (v) => text(v).toUpperCase().replace(/-/g, ':');
const shape = (u) => ({ id: u.id, serialNo: u.serial_no ?? '', mac: u.mac ?? '', brand: u.brand ?? '', specs: u.specs ?? '', auto: !!u.auto, createdAt: u.created_at });

// "SN-0001, AA:BB:CC:DD:EE:01" -> { serial, mac } (the MAC is optional)
function parseLine(line) {
  const m = String(line ?? '').match(MAC_IN_TEXT);
  return { mac: m ? normMac(m[0]) : null, serial: serialOf(String(line ?? '').replace(MAC_IN_TEXT, '').replace(/[,;\t]+/g, ' ')) || null };
}

function check(error) {
  if (error?.code === '23505') {
    throw bad(/mac/.test(error.message) ? 'That MAC address is already in the inventory.' : 'That serial number already exists.', 409);
  }
  if (error) throw new Error(`${error.message} (run supabase/units-mac.sql in the Supabase SQL Editor)`);
}

r.get('/', wrap(async (_req, res) => {
  const { data, error } = await supabase.from('units').select(COLS).order('serial_no');
  check(error);
  res.json(data.map(shape));
}));

// Add stock units: one per entry, "serial" or "serial, MAC".
r.post('/', wrap(async (req, res) => {
  const seenS = new Set(), seenM = new Set();
  const items = (req.body?.serials || []).map(parseLine).filter((p) => (p.serial || p.mac) && !(p.serial && seenS.has(p.serial)) && !(p.mac && seenM.has(p.mac)) && (seenS.add(p.serial), seenM.add(p.mac), true)).slice(0, 500);
  if (!items.length) throw bad('Enter at least one serial number or MAC address.');
  for (const p of items) if (p.mac && !MAC_FULL.test(p.mac)) throw bad(`MAC is not valid: ${p.mac}`);
  const serials = items.map((p) => p.serial).filter(Boolean), macs = items.map((p) => p.mac).filter(Boolean);
  const dup = [];
  if (serials.length) { const { data, error } = await supabase.from('units').select('serial_no').in('serial_no', serials); check(error); dup.push(...data.map((h) => h.serial_no)); }
  if (macs.length) { const { data, error } = await supabase.from('units').select('mac').in('mac', macs); check(error); dup.push(...data.map((h) => h.mac)); }
  if (dup.length) throw bad(`Already in the list: ${dup.join(', ')}`, 409);
  const rows = items.map((p) => ({ serial_no: p.serial, mac: p.mac, brand: text(req.body?.brand) || null, specs: text(req.body?.specs) || null, auto: false }));
  const { data, error } = await supabase.from('units').insert(rows).select(COLS);
  check(error);
  await auditMany(req, [null], 'system unit added', items.map((p) => p.serial || p.mac).join(', '));
  res.status(201).json(data.map(shape));
}));

// Bring the workstations that already have a MAC on the floor plan into the units list.
r.post('/sync', wrap(async (req, res) => {
  const { data: sts, error: e1 } = await supabase.from('stations').select('box_id, mac, serial_no').not('mac', 'is', null);
  check(e1);
  const { data: units, error: e2 } = await supabase.from('units').select('id, mac, serial_no');
  check(e2);
  const byMac = new Set(units.filter((u) => u.mac).map((u) => u.mac));
  const stock = new Map(units.filter((u) => !u.mac && u.serial_no).map((u) => [u.serial_no, u]));
  const used = new Set(units.map((u) => u.serial_no).filter(Boolean));
  const inserts = [];
  let linked = 0;
  for (const s of sts) {
    if (!s.mac || byMac.has(s.mac)) continue;
    byMac.add(s.mac);
    const serial = serialOf(s.serial_no) || null;
    const u = serial && stock.get(serial);
    if (u) { const { error } = await supabase.from('units').update({ mac: s.mac }).eq('id', u.id); check(error); linked += 1; continue; }
    const own = serial && !used.has(serial) ? serial : null;
    if (own) used.add(own);
    inserts.push({ mac: s.mac, serial_no: own, auto: true });
  }
  if (inserts.length) { const { error } = await supabase.from('units').insert(inserts); check(error); }
  res.json({ added: inserts.length, linked });
}));

r.put('/:id', wrap(async (req, res) => {
  const b = req.body || {};
  const { data: before } = await supabase.from('units').select(COLS).eq('id', req.params.id).maybeSingle();
  if (!before) throw bad('Unit not found.', 404);
  const now = new Date().toISOString();
  const patch = { updated_at: now };
  if ('serialNo' in b) patch.serial_no = serialOf(b.serialNo) || null;
  if ('mac' in b) {
    const m = normMac(b.mac);
    if (m && !MAC_FULL.test(m)) throw bad('MAC must look like AA:BB:CC:DD:EE:FF.');
    patch.mac = m || null;
  }
  if ('brand' in b) patch.brand = text(b.brand) || null;
  if ('specs' in b) patch.specs = text(b.specs) || null;
  if (!('serial_no' in patch ? patch.serial_no : before.serial_no) && !('mac' in patch ? patch.mac : before.mac)) throw bad('A unit needs a serial number or a MAC address.');
  const { data, error } = await supabase.from('units').update(patch).eq('id', req.params.id).select(COLS).single();
  check(error);
  // serial number edited here: the workstation with this unit's MAC gets it too
  if (data.mac && 'serialNo' in b && before.serial_no !== data.serial_no) {
    const { data: sts } = await supabase.from('stations').select('box_id').eq('mac', data.mac);
    if (sts?.length) {
      await supabase.from('stations').update({ serial_no: data.serial_no, updated_at: now }).eq('mac', data.mac);
      await auditMany(req, sts.map((s) => s.box_id), 'edited', `Serial no.: ${before.serial_no || '—'} → ${data.serial_no || '—'} (from the system units list)`);
    }
  }
  res.json(shape(data));
}));

r.delete('/:id', wrap(async (req, res) => {
  const { data: before } = await supabase.from('units').select(COLS).eq('id', req.params.id).maybeSingle();
  const { error } = await supabase.from('units').delete().eq('id', req.params.id);
  check(error);
  if (before) await auditMany(req, [null], 'system unit deleted', before.serial_no || before.mac);
  res.status(204).end();
}));

export default r;
