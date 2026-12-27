import { useEffect, useState } from 'react';
import RemarkLogs from './RemarkLogs.jsx';
import HistoryList from './HistoryList.jsx';
import { STATUS_LABEL, warrantyState } from '../utils/stations.js';

export default function StationPanel({ boxId, station, isDup, canEdit, unit, onEdit, onChange, onClose, onRemoveBox, onSave }) {
  const [tab, setTab] = useState(null); // 'logs' | 'history'
  useEffect(() => setTab(null), [boxId]);
  const removeBtn = canEdit && <button className="danger" style={{ marginTop: 14 }} onClick={() => onRemoveBox(boxId)}>Delete this box</button>;

  if (!station) return (
    <aside className="panel">
      <header><h2>Box {boxId}</h2><button className="link" onClick={onClose}>Close</button></header>
      <p className="muted">No station here yet.</p>
      {unit && <p className="muted">System unit: {[unit.brand, unit.serialNo].filter(Boolean).join(' · ') || unit.mac}</p>}
      {canEdit && (
        <div className="row">
          <button className="primary" onClick={() => onEdit(boxId)}>Add station</button>
          <button title="Station exists but is not used" onClick={() => onSave(boxId, { workstationNo: boxId, status: 'unused' })}>Not used</button>
          <button title="Port does not work" onClick={() => onSave(boxId, { workstationNo: boxId, status: 'dead' })}>Dead port</button>
        </div>
      )}
      <div className="row"><button onClick={() => setTab(tab === 'history' ? null : 'history')}>History</button></div>
      {tab === 'history' && <HistoryList box={boxId} />}
      <div>{removeBtn}</div>
    </aside>
  );

  const w = warrantyState(station.warrantyDate);
  const open = station.remarks.filter((m) => m.status === 'open').length;
  // [label, value, always show?]
  const rows = [
    ['Workstation no.', station.workstationNo, 1], ['Project', station.project, 1], ['Team leader', station.teamLeader, 1], ['Client', station.client, 1],
    ['MAC', station.mac, 1], ['IP', station.ip, 1], ['System unit', unit && ([unit.brand, unit.serialNo].filter(Boolean).join(' · ') || unit.mac)], ['Hostname', station.hostname], ['Asset tag', station.assetTag], ['Serial no.', station.serialNo], ['OS', station.os],
    ['Warranty until', station.warrantyDate && `${station.warrantyDate}${w === 'expired' ? ' (expired)' : w === 'soon' ? ' (ending soon)' : ''}`],
    ['Monitor', station.monitor], ['Peripherals', station.peripherals], ['Specs', station.specs, 1],
    ...(station.status === 'dead' ? [['Switch', station.switchName, 1], ['Patch panel port', station.patchPort, 1], ['VLAN', station.vlan, 1]] : []),
  ].filter(([, v, always]) => always || v);

  return (
    <aside className="panel">
      <header><h2>{station.workstationNo} <span>box {boxId}</span></h2><button className="link" onClick={onClose}>Close</button></header>
      {isDup && <p className="warn">This IP or MAC is also used by another station.</p>}
      {station.status === 'dead' && <p className="deadnote">Dead port: this port is not working.</p>}
      {station.status === 'unused' && <p className="unusednote">Not used: this station is currently unused.</p>}
      <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v || <i>not set</i>}</dd></div>)}</dl>
      <div className="row">
        {canEdit && <button onClick={() => onEdit(boxId)}>Edit info</button>}
        <button className={tab === 'logs' ? 'primary' : ''} onClick={() => setTab(tab === 'logs' ? null : 'logs')}>Remarks ({station.remarks.length}{open ? `, ${open} open` : ''})</button>
        <button className={tab === 'history' ? 'primary' : ''} onClick={() => setTab(tab === 'history' ? null : 'history')}>History</button>
      </div>
      {canEdit && (
        <>
          <div className="muted" style={{ marginTop: 12 }}>Status</div>
          <div className="row" style={{ marginTop: 4 }}>
            {Object.entries(STATUS_LABEL).map(([v, label]) => (
              <button key={v} className={station.status === v ? 'primary' : ''} onClick={() => station.status !== v && onSave(boxId, { ...station, status: v })}>{label}</button>
            ))}
          </div>
        </>
      )}
      {tab === 'logs' && <RemarkLogs station={station} onChange={onChange} canEdit={canEdit} />}
      {tab === 'history' && <HistoryList box={boxId} />}
      {removeBtn}
    </aside>
  );
}
