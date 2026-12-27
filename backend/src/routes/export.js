import { Router } from 'express';
import ExcelJS from 'exceljs';
import { supabase } from '../services/supabase.js';
import { wrap } from '../middleware/wrap.js';
import { COLS, shape } from '../services/stationShape.js';

const r = Router();
const STATUS = { active: 'In use', unused: 'Not used', dead: 'Dead port' };
const FILL = { active: 'FFBFE6D0', unused: 'FFC4CAD3', dead: 'FFE5534B' };
const CATEGORY = { general: 'General', repair: 'Repair', replacement: 'Replacement', cleaning: 'Cleaning', network: 'Network', other: 'Other' };
const fill = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });

function header(ws) {
  const row = ws.getRow(1);
  row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  row.fill = fill('FF1F6F5C');
  row.alignment = { vertical: 'middle' };
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columns.length } };
}

r.get('/xlsx', wrap(async (req, res) => {
  const { data, error } = await supabase.from('stations').select(COLS);
  if (error) throw new Error(error.message);
  const rows = data.map(shape).sort((a, b) => a.boxId.localeCompare(b.boxId, undefined, { numeric: true }));

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Workstation inventory';

  const ws = wb.addWorksheet('Stations');
  ws.columns = [
    ['Box', 'boxId', 8], ['Workstation no.', 'workstationNo', 16], ['Status', 'statusText', 11], ['Project', 'project', 18],
    ['Team leader', 'teamLeader', 18], ['Client', 'client', 18], ['MAC', 'mac', 19], ['IP', 'ip', 15], ['Hostname', 'hostname', 16],
    ['Asset tag', 'assetTag', 14], ['Serial no.', 'serialNo', 16], ['OS', 'os', 14], ['Warranty until', 'warrantyDate', 14],
    ['Monitor', 'monitor', 18], ['Peripherals', 'peripherals', 22], ['Specs', 'specs', 36], ['Switch', 'switchName', 14],
    ['Patch port', 'patchPort', 12], ['VLAN', 'vlan', 8], ['Open follow-ups', 'open', 14],
  ].map(([h, key, width]) => ({ header: h, key, width }));
  rows.forEach((s) => {
    const row = ws.addRow({ ...s, statusText: STATUS[s.status], open: s.remarks.filter((m) => m.status === 'open').length });
    const cell = row.getCell('statusText');
    cell.fill = fill(FILL[s.status]);
    if (s.status === 'dead') cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  });
  header(ws);

  const wr = wb.addWorksheet('Remarks');
  wr.columns = [['Box', 'boxId', 8], ['Workstation no.', 'ws', 16], ['Date', 'date', 12], ['Category', 'category', 14], ['Status', 'status', 10], ...(req.user.role === 'admin' ? [['By', 'author', 14]] : []), ['Remark', 'text', 70]]
    .map(([h, key, width]) => ({ header: h, key, width }));
  rows.forEach((s) => s.remarks.forEach((m) => wr.addRow({
    boxId: s.boxId, ws: s.workstationNo, date: m.date, category: CATEGORY[m.category] || m.category,
    status: m.status === 'open' ? 'Open' : 'Closed', author: m.author || '', text: m.text,
  })));
  header(wr);

  const sm = wb.addWorksheet('Summary');
  sm.columns = [{ width: 28 }, { width: 12 }];
  const block = (title, getter) => {
    const counts = {};
    rows.forEach((s) => { const v = getter(s) || 'Not set'; counts[v] = (counts[v] || 0) + 1; });
    const t = sm.addRow([title, 'Stations']);
    t.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    t.fill = fill('FF1F6F5C');
    Object.entries(counts).sort((a, b) => b[1] - a[1]).forEach(([k, n]) => sm.addRow([k, n]));
    sm.addRow([]);
  };
  block('Status', (s) => STATUS[s.status]);
  block('Project', (s) => s.project);
  block('Team leader', (s) => s.teamLeader);
  block('Client', (s) => s.client);

  const { data: units } = await supabase.from('units').select('serial_no, mac, brand, specs, box_id').order('serial_no');
  const wu = wb.addWorksheet('System units');
  wu.columns = [['Serial no.', 'serial', 22], ['MAC', 'mac', 19], ['Brand', 'brand', 18], ['Specs', 'specs', 40], ['Deployed to', 'where', 28]].map(([h, key, width]) => ({ header: h, key, width }));
  (units || []).forEach((u) => {
    // deployed = the unit's MAC is entered on a workstation in the floor plan (a unit without a MAC: the same serial number)
    const s = u.mac ? rows.find((x) => x.mac === u.mac) : rows.find((x) => u.serial_no && (x.serialNo || '').trim().toUpperCase() === u.serial_no);
    wu.addRow({ serial: u.serial_no || '', mac: u.mac || '', brand: u.brand || '', specs: u.specs || '', where: s ? `${s.workstationNo} (box ${s.boxId})` : 'In stock' });
  });
  header(wu);

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="workstations.xlsx"');
  await wb.xlsx.write(res);
  res.end();
}));

export default r;
