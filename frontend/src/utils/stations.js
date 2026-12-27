import { authHeader } from '../api/auth.js';

export const STATUS_LABEL = { active: 'In use', unused: 'Not used', dead: 'Dead port' };
export const STATUS_COLOR = { active: '#bfe6d0', unused: '#c4cad3', dead: '#e5534b' };
export const CATEGORY_LABEL = { general: 'General', repair: 'Repair', replacement: 'Replacement', cleaning: 'Cleaning', network: 'Network', other: 'Other' };

const raw = (s, k) => (k === 'status' ? s.status || 'active' : s[k] || '');
const shownValue = (s, k) => (k === 'status' ? STATUS_LABEL[s.status || 'active'] : s[k]) || '';

// Box ids whose IP or MAC is used by more than one station.
export function findDuplicates(stations) {
  const seen = {}, dup = new Set();
  for (const s of Object.values(stations)) {
    for (const key of ['ip', 'mac']) {
      if (!s[key]) continue;
      const k = `${key}:${s[key]}`;
      (seen[k] ||= []).push(s.boxId);
    }
  }
  Object.values(seen).filter((l) => l.length > 1).forEach((l) => l.forEach((id) => dup.add(id)));
  return dup;
}

// "Color by": a color per box plus the legend. For status the CSS colors are used.
export function colorize(stations, field) {
  const list = Object.values(stations);
  const count = (fn) => list.filter(fn).length;
  if (field === 'status') {
    return { colors: {}, legend: Object.keys(STATUS_LABEL).map((k) => ({ label: STATUS_LABEL[k], color: STATUS_COLOR[k], count: count((s) => (s.status || 'active') === k) })) };
  }
  const values = [...new Set(list.map((s) => shownValue(s, field)).filter(Boolean))].sort();
  const palette = Object.fromEntries(values.map((v, i) => [v, `hsl(${Math.round((i * 137.5) % 360)} 65% 76%)`]));
  const colors = {};
  list.forEach((s) => { colors[s.boxId] = palette[shownValue(s, field)] || '#eef0f3'; });
  const legend = values.map((v) => ({ label: v, color: palette[v], count: count((s) => shownValue(s, field) === v) }));
  legend.push({ label: 'Not set', color: '#eef0f3', count: count((s) => !shownValue(s, field)) });
  return { colors, legend };
}

export const matchesFilters = (s, f) => !!s && ['project', 'teamLeader', 'client', 'status'].every((k) => !f[k] || raw(s, k) === f[k]);

// 'expired' | 'soon' (within 60 days) | ''
export function warrantyState(date) {
  if (!date) return '';
  const days = (new Date(`${date}T00:00:00`) - new Date()) / 86400000;
  return days < 0 ? 'expired' : days <= 60 ? 'soon' : '';
}

function save(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  a.click();
  URL.revokeObjectURL(a.href);
}

export function downloadCSV(stations) {
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['Box', 'Workstation No.', 'Project', 'Team leader', 'Client', 'Status', 'MAC', 'IP', 'Hostname', 'Asset tag', 'Serial no.', 'OS', 'Warranty until', 'Monitor', 'Peripherals', 'Specs', 'Switch', 'Patch port', 'VLAN', 'Latest remark']];
  Object.values(stations).forEach((s) => {
    const last = s.remarks.at(-1);
    rows.push([s.boxId, s.workstationNo, s.project, s.teamLeader, s.client, STATUS_LABEL[s.status] || 'In use', s.mac, s.ip, s.hostname, s.assetTag, s.serialNo, s.os, s.warrantyDate, s.monitor, s.peripherals, s.specs, s.switchName, s.patchPort, s.vlan, last ? `${last.date}: ${last.text}` : '']);
  });
  save(new Blob([rows.map((r) => r.map(q).join(',')).join('\n')], { type: 'text/csv' }), 'workstations.csv');
}

export async function downloadXlsx() {
  const res = await fetch('/api/export/xlsx', { headers: authHeader() });
  if (!res.ok) throw new Error('Could not create the Excel file.');
  save(await res.blob(), 'workstations.xlsx');
}

// ---- system units: deployment is read from the floor plan ----
export const norm = (s) => String(s ?? '').trim().toUpperCase();

// serial number (as typed on the workstations) -> the stations that carry it
export function deployMap(stations) {
  const m = new Map();
  Object.values(stations).forEach((s) => {
    const k = norm(s.serialNo);
    if (!k) return;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(s);
  });
  return m;
}

// ---- system units: deployment follows the MAC address entered on the floor plan ----
export const normMac = (m) => String(m ?? '').trim().toUpperCase().replace(/-/g, ':');
const MAC_IN_TEXT = /([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}/;

// "SN-0001, AA:BB:CC:DD:EE:01" -> { serial, mac }  (the MAC is optional)
export function parseUnitLine(line) {
  const m = String(line ?? '').match(MAC_IN_TEXT);
  const serial = String(line ?? '').replace(MAC_IN_TEXT, '').replace(/[,;\t]+/g, ' ').trim();
  return { serial: norm(serial), mac: m ? normMac(m[0]) : '' };
}

export function deployIndex(stations) {
  const byMac = new Map(), bySerial = new Map();
  const add = (map, key, s) => { if (key) { if (!map.has(key)) map.set(key, []); map.get(key).push(s); } };
  Object.values(stations).forEach((s) => { add(byMac, normMac(s.mac), s); add(bySerial, norm(s.serialNo), s); });
  return { byMac, bySerial };
}

// Workstations a unit is deployed to. By MAC; a unit that has no MAC yet falls back to its serial number.
export const stationsOf = (u, idx) => (u.mac ? idx.byMac.get(normMac(u.mac)) : idx.bySerial.get(norm(u.serialNo))) || [];
