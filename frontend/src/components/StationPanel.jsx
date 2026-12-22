import { useEffect, useState } from 'react';
import RemarkLogs from './RemarkLogs.jsx';

export default function StationPanel({ boxId, station, isDup, onEdit, onChange, onClose, custom, onRemoveBox, onSave }) {
  const [showLogs, setShowLogs] = useState(false);
  useEffect(() => setShowLogs(false), [boxId]);
  const removeBtn = <button className="danger" style={{ marginTop: 14 }} onClick={() => onRemoveBox(boxId)}>Delete this box</button>;

  if (!boxId) return <aside className="panel"><p className="muted">Click a box on the floor plan to see its details.</p></aside>;

  if (!station) return (
    <aside className="panel">
      <header><h2>Box {boxId}</h2><button className="link" onClick={onClose}>Close</button></header>
      <p className="muted">No station here yet.</p>
      <div className="row">
        <button className="primary" onClick={() => onEdit(boxId)}>Add station</button>
        <button title="Station exists but is not used" onClick={() => onSave(boxId, { workstationNo: boxId, status: 'unused' })}>Not used</button>
        <button title="Port does not work" onClick={() => onSave(boxId, { workstationNo: boxId, status: 'dead' })}>Dead port</button>
      </div>
      <div>{removeBtn}</div>
    </aside>
  );

  const rows = [['Workstation no.', station.workstationNo], ['Project', station.project], ['Team leader', station.teamLeader], ['Client', station.client], ['MAC', station.mac], ['IP', station.ip], ['Specs', station.specs]];
  return (
    <aside className="panel">
      <header><h2>{station.workstationNo} <span>box {boxId}</span></h2><button className="link" onClick={onClose}>Close</button></header>
      {isDup && <p className="warn">This IP or MAC is also used by another station.</p>}
      {station.status === 'dead' && <p className="deadnote">Dead port: this port is not working.</p>}
      {station.status === 'unused' && <p className="unusednote">Not used: this station is currently unused.</p>}
      <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v || <i>not set</i>}</dd></div>)}</dl>
      <div className="row">
        <button onClick={() => onEdit(boxId)}>Edit info</button>
        <button className={showLogs ? 'primary' : ''} onClick={() => setShowLogs(!showLogs)}>Remark logs ({station.remarks.length})</button>
      </div>
      <div className="muted" style={{ marginTop: 12 }}>Status</div>
      <div className="row" style={{ marginTop: 4 }}>
        {[['active', 'In use'], ['unused', 'Not used'], ['dead', 'Dead port']].map(([v, label]) => (
          <button key={v} className={station.status === v ? 'primary' : ''} onClick={() => station.status !== v && onSave(boxId, { ...station, status: v })}>{label}</button>
        ))}
      </div>
      {showLogs && <RemarkLogs station={station} onChange={onChange} />}
      {removeBtn}
    </aside>
  );
}
