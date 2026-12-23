export const COLS = '*, remarks(id, date, text, created_at, author, category, status)';

// camelCase field (frontend) -> column (database)
export const MAP = {
  workstationNo: 'workstation_no', project: 'project', teamLeader: 'team_leader', client: 'client',
  mac: 'mac', ip: 'ip', specs: 'specs', status: 'status', assetTag: 'asset_tag', serialNo: 'serial_no',
  hostname: 'hostname', os: 'os', warrantyDate: 'warranty_date', monitor: 'monitor', peripherals: 'peripherals',
  switchName: 'switch_name', patchPort: 'patch_port', vlan: 'vlan',
};

export const shape = (s) => ({
  boxId: s.box_id,
  ...Object.fromEntries(Object.entries(MAP).map(([k, col]) => [k, s[col] ?? (k === 'status' ? 'active' : '')])),
  updatedAt: s.updated_at,
  remarks: (s.remarks || [])
    .map((m) => ({ ...m, category: m.category || 'general', status: m.status || 'closed' }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.created_at.localeCompare(b.created_at)),
});
