import { supabase } from './supabase.js';

const LABELS = {
  workstationNo: 'Workstation no.', project: 'Project', teamLeader: 'Team leader', client: 'Client', mac: 'MAC', ip: 'IP',
  specs: 'Specs', status: 'Status', assetTag: 'Asset tag', serialNo: 'Serial no.', hostname: 'Hostname', os: 'OS',
  warrantyDate: 'Warranty', monitor: 'Monitor', peripherals: 'Peripherals', switchName: 'Switch', patchPort: 'Patch port', vlan: 'VLAN',
};

// "IP: 10.0.0.1 → 10.0.0.2; Status: active → dead"
export const describe = (a, b) => Object.keys(LABELS)
  .filter((k) => (a?.[k] ?? '') !== (b?.[k] ?? ''))
  .map((k) => `${LABELS[k]}: ${a?.[k] || '—'} → ${b?.[k] || '—'}`)
  .join('; ');

// History must never break the real action, so errors are ignored.
export async function auditMany(req, ids, action, details = '') {
  try {
    await supabase.from('history').insert(ids.map((id) => ({ username: req.user?.username ?? null, box_id: id, action, details })));
  } catch { /* ignore */ }
}
export const audit = (req, boxId, action, details = '') => auditMany(req, [boxId], action, details);
