const IPV4 = /^((25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(25[0-5]|2[0-4]\d|1?\d?\d)$/;
const MAC = /^([0-9A-F]{2}[:-]){5}[0-9A-F]{2}$/i;
const bad = (msg) => Object.assign(new Error(msg), { status: 400 });
const text = (v) => String(v ?? '').trim();
export const CATEGORIES = ['general', 'repair', 'replacement', 'cleaning', 'network', 'other'];

export function validateStation(req, _res, next) {
  const b = req.body || {};
  const s = {
    workstationNo: text(b.workstationNo),
    mac: text(b.mac).toUpperCase().replace(/-/g, ':'),
    ip: text(b.ip),
    specs: text(b.specs),
    project: text(b.project),
    status: ['active', 'unused', 'dead'].includes(b.status) ? b.status : 'active',
    teamLeader: text(b.teamLeader),
    client: text(b.client),
    assetTag: text(b.assetTag), serialNo: text(b.serialNo), hostname: text(b.hostname), os: text(b.os),
    warrantyDate: text(b.warrantyDate), monitor: text(b.monitor), peripherals: text(b.peripherals),
    switchName: text(b.switchName), patchPort: text(b.patchPort), vlan: text(b.vlan),
  };
  if (!s.workstationNo) return next(bad('Workstation no. is required.'));
  if (s.mac && !MAC.test(s.mac)) return next(bad('MAC must look like AA:BB:CC:DD:EE:FF.'));
  if (s.ip && !IPV4.test(s.ip)) return next(bad('IP must be a valid IPv4 address, e.g. 192.168.1.20.'));
  if (s.warrantyDate && !/^\d{4}-\d{2}-\d{2}$/.test(s.warrantyDate)) return next(bad('Warranty date is not valid.'));
  req.station = s;
  next();
}

export function validateRemark(req, _res, next) {
  const { date, text: t, category, status } = req.body || {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return next(bad('Pick a valid date.'));
  if (!text(t)) return next(bad('Write the remark first.'));
  req.remark = { date, text: text(t), category: CATEGORIES.includes(category) ? category : 'general', status: status === 'open' ? 'open' : 'closed' };
  next();
}
