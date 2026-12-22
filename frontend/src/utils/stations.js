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

export function downloadCSV(stations) {
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['Box', 'Workstation No.', 'Project', 'Team leader', 'Client', 'Status', 'MAC', 'IP', 'Specs', 'Latest remark']];
  Object.values(stations).forEach((s) => {
    const last = s.remarks.at(-1);
    rows.push([s.boxId, s.workstationNo, s.project, s.teamLeader, s.client, ({ dead: 'Dead port', unused: 'Not used' }[s.status] || 'In use'), s.mac, s.ip, s.specs, last ? `${last.date}: ${last.text}` : '']);
  });
  const blob = new Blob([rows.map((r) => r.map(q).join(',')).join('\n')], { type: 'text/csv' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'workstations.csv' });
  a.click();
  URL.revokeObjectURL(a.href);
}
