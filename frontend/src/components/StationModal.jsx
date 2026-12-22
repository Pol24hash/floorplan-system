import { useEffect, useState } from 'react';
import OptionSelect from './OptionSelect.jsx';

export default function StationModal({ boxId, station, projects = [], onAddProject, options = {}, onAddOption, onSave, onRemove, onClose }) {
  const [f, setF] = useState({ workstationNo: station?.workstationNo ?? boxId, mac: station?.mac ?? '', ip: station?.ip ?? '', specs: station?.specs ?? '', project: station?.project ?? '', status: station?.status ?? 'active', teamLeader: station?.teamLeader ?? '', client: station?.client ?? '' });
  const [err, setErr] = useState('');
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const pick = (e) => (e.target.value === '__new__' ? setAdding(true) : setF({ ...f, project: e.target.value }));
  const addProject = async () => {
    try {
      const list = await onAddProject(newName);
      const name = list.find((p) => p.toLowerCase() === newName.trim().toLowerCase());
      setF({ ...f, project: name }); setAdding(false); setNewName(''); setErr('');
    } catch (x) { setErr(x.message); }
  };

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
      <form className="modal" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>{station ? 'Edit station' : 'Add station'} <span>box {boxId}</span></h2>
        <label>Workstation no.<input value={f.workstationNo} onChange={set('workstationNo')} autoFocus /></label>
        <label>Project name
          <select value={adding ? '__new__' : f.project} onChange={pick}>
            <option value="">No project</option>
            {projects.map((p) => <option key={p} value={p}>{p}</option>)}
            <option value="__new__">+ Add new project…</option>
          </select>
        </label>
        {adding && (
          <div className="row">
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="New project name" autoFocus
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addProject(); } }} />
            <button type="button" className="primary" onClick={addProject}>Add</button>
            <button type="button" onClick={() => { setAdding(false); setNewName(''); }}>Cancel</button>
          </div>
        )}
        <OptionSelect label="Team leader" value={f.teamLeader} options={options.team_leader || []}
          onChange={(v) => setF((p) => ({ ...p, teamLeader: v }))} onAdd={(n) => onAddOption('team_leader', n)} />
        <OptionSelect label="Client" value={f.client} options={options.client || []}
          onChange={(v) => setF((p) => ({ ...p, client: v }))} onAdd={(n) => onAddOption('client', n)} />
        <label>MAC address<input value={f.mac} onChange={set('mac')} placeholder="AA:BB:CC:DD:EE:FF" /></label>
        <label>IP address<input value={f.ip} onChange={set('ip')} placeholder="192.168.1.20" /></label>
        <label>Specs<textarea rows="4" value={f.specs} onChange={set('specs')} placeholder="CPU, RAM, storage, monitor…" /></label>
        <label>Status
          <select value={f.status} onChange={set('status')}>
            <option value="active">In use</option>
            <option value="unused">Not used</option>
            <option value="dead">Dead port</option>
          </select>
        </label>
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
