const IPV4 = /^((25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(25[0-5]|2[0-4]\d|1?\d?\d)$/;
const MAC = /^([0-9A-F]{2}[:-]){5}[0-9A-F]{2}$/i;
const bad = (msg) => Object.assign(new Error(msg), { status: 400 });

export function validateStation(req, _res, next) {
  const b = req.body || {};
  const s = {
    workstationNo: String(b.workstationNo ?? '').trim(),
    mac: String(b.mac ?? '').trim().toUpperCase().replace(/-/g, ':'),
    ip: String(b.ip ?? '').trim(),
    specs: String(b.specs ?? '').trim(),
    project: String(b.project ?? '').trim(),
    status: ['active', 'unused', 'dead'].includes(b.status) ? b.status : 'active',
    teamLeader: String(b.teamLeader ?? '').trim(),
    client: String(b.client ?? '').trim(),
  };
  if (!s.workstationNo) return next(bad('Workstation no. is required.'));
  if (s.mac && !MAC.test(s.mac)) return next(bad('MAC must look like AA:BB:CC:DD:EE:FF.'));
  if (s.ip && !IPV4.test(s.ip)) return next(bad('IP must be a valid IPv4 address, e.g. 192.168.1.20.'));
  req.station = s;
  next();
}

export function validateRemark(req, _res, next) {
  const { date, text } = req.body || {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return next(bad('Pick a valid date.'));
  if (!String(text || '').trim()) return next(bad('Write the remark first.'));
  req.remark = { date, text: String(text).trim() };
  next();
}
