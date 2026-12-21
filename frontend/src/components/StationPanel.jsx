import { useEffect, useState } from 'react';
import RemarkLogs from './RemarkLogs.jsx';

export default function StationPanel({ boxId, station, isDup, onEdit, onChange, onClose }) {
  const [showLogs, setShowLogs] = useState(false);
  useEffect(() => setShowLogs(false), [boxId]);

  if (!boxId) return <aside className="panel"><p className="muted">Click a box on the floor plan to see its details.</p></aside>;

  if (!station) return (
    <aside className="panel">
      <header><h2>Box {boxId}</h2><button className="link" onClick={onClose}>Close</button></header>
      <p className="muted">No station here yet.</p>
      <button className="primary" onClick={() => onEdit(boxId)}>Add station</button>
    </aside>
  );

  const rows = [['Workstation no.', station.workstationNo], ['Project', station.project], ['MAC', station.mac], ['IP', station.ip], ['Specs', station.specs]];
  return (
    <aside className="panel">
      <header><h2>{station.workstationNo} <span>box {boxId}</span></h2><button className="link" onClick={onClose}>Close</button></header>
      {isDup && <p className="warn">This IP or MAC is also used by another station.</p>}
      <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v || <i>not set</i>}</dd></div>)}</dl>
      <div className="row">
        <button onClick={() => onEdit(boxId)}>Edit info</button>
        <button className={showLogs ? 'primary' : ''} onClick={() => setShowLogs(!showLogs)}>Remark logs ({station.remarks.length})</button>
      </div>
      {showLogs && <RemarkLogs station={station} onChange={onChange} />}
    </aside>
  );
}
