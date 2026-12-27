import { useEffect, useState } from 'react';
import OptionSelect from './OptionSelect.jsx';

const EXTRA = ['hostname', 'assetTag', 'serialNo', 'os', 'warrantyDate', 'monitor', 'peripherals', 'switchName', 'patchPort', 'vlan'];

export default function StationModal({ boxId, station, projects = [], onAddProject, options = {}, onAddOption, onSave, onRemove, onClose }) {
  const [f, setF] = useState({
    workstationNo: station?.workstationNo ?? boxId, status: station?.status ?? 'active', project: station?.project ?? '',
    teamLeader: station?.teamLeader ?? '', client: station?.client ?? '', mac: station?.mac ?? '', ip: station?.ip ?? '', specs: station?.specs ?? '',
    ...Object.fromEntries(EXTRA.map((k) => [k, station?.[k] ?? ''])),
  });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const text = (k, label, props = {}) => <label>{label}<input value={f[k]} onChange={set(k)} {...props} /></label>;

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    try { await onSave(boxId, f); onClose(); } catch (x) { setErr(x.message); }
  };

  return (
    <div className="backdrop" onMouseDown={onClose}>
      <form className="modal wide" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>{station ? 'Edit station' : 'Add station'} <span>box {boxId}</span></h2>
        <div className="grid2">
          {text('workstationNo', 'Workstation no.', { autoFocus: true })}
          <label>Status
            <select value={f.status} onChange={set('status')}>
              <option value="active">In use</option><option value="unused">Not used</option><option value="dead">Dead port</option>
            </select>
          </label>
          <div><OptionSelect label="Project name" value={f.project} options={projects} onChange={(v) => setF((p) => ({ ...p, project: v }))} onAdd={onAddProject} /></div>
          <div><OptionSelect label="Team leader" value={f.teamLeader} options={options.team_leader || []} onChange={(v) => setF((p) => ({ ...p, teamLeader: v }))} onAdd={(n) => onAddOption('team_leader', n)} /></div>
          <div><OptionSelect label="Client" value={f.client} options={options.client || []} onChange={(v) => setF((p) => ({ ...p, client: v }))} onAdd={(n) => onAddOption('client', n)} /></div>
          {text('hostname', 'Hostname')}
          {text('ip', 'IP address', { placeholder: '192.168.1.20' })}
          {text('mac', 'MAC address', { placeholder: 'AA:BB:CC:DD:EE:FF' })}
          {text('assetTag', 'Asset tag')}
          {text('serialNo', 'Serial no.')}
          {text('os', 'Operating system')}
          {text('warrantyDate', 'Warranty until', { type: 'date' })}
          {text('monitor', 'Monitor')}
          {text('peripherals', 'Peripherals (keyboard, mouse, headset…)')}
          <label className="span2">Specs<textarea rows="3" value={f.specs} onChange={set('specs')} placeholder="CPU, RAM, storage…" /></label>
          <p className="muted span2">The MAC address and serial number also appear in the System units list automatically.</p>
          {f.status === 'dead' && (
            <>
              <h3 className="span2 sub">Dead port details</h3>
              {text('switchName', 'Switch name')}
              {text('patchPort', 'Patch panel port')}
              {text('vlan', 'VLAN')}
            </>
          )}
        </div>
        {err && <p className="error">{err}</p>}
        <div className="row">
          {station && <button type="button" className="danger" onClick={async () => { if (confirm(`Remove station ${station.workstationNo}? Its remark logs will be deleted too.`)) { await onRemove(boxId); onClose(); } }}>Remove station</button>}
          <span className="grow" />
          <button type="button" onClick={onClose}>Cancel</button>
          <button className="primary">Save station</button>
        </div>
      </form>
    </div>
  );
}
