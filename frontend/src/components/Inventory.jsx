import { useMemo, useState } from 'react';
import { STATUS_LABEL } from '../utils/stations.js';

const COLS = [['boxId', 'Box'], ['workstationNo', 'Workstation'], ['status', 'Status'], ['project', 'Project'], ['teamLeader', 'Team leader'], ['client', 'Client'], ['ip', 'IP'], ['mac', 'MAC'], ['hostname', 'Hostname'], ['assetTag', 'Asset tag'], ['unit', 'System unit'], ['warrantyDate', 'Warranty']];

export default function Inventory({ stations, onOpen, unitByBox = {} }) {
  const [q, setQ] = useState('');
  const [sort, setSort] = useState({ key: 'boxId', dir: 1 });

  const unitText = (s) => { const u = unitByBox[s.boxId]; return u ? ([u.brand, u.serialNo].filter(Boolean).join(' · ') || u.mac) : ''; };
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const val = (s, k) => (k === 'status' ? STATUS_LABEL[s.status || 'active'] : k === 'unit' ? unitText(s) : s[k]) || '';
    return Object.values(stations)
      .filter((s) => !needle || COLS.some(([k]) => val(s, k).toLowerCase().includes(needle)))
      .sort((a, b) => sort.dir * String(val(a, sort.key)).localeCompare(String(val(b, sort.key)), undefined, { numeric: true }));
  }, [stations, q, sort, unitByBox]);

  return (
    <div className="dash space inv">
      <div className="ring" />
      <section className="dhero small">
        <span className="eyebrow">Asset inventory</span>
        <h1>Every workstation, <span className="dim">in one table.</span></h1>
        <div className="row">
          <input className="invsearch" placeholder="Search the inventory" value={q} onChange={(e) => setQ(e.target.value)} />
          <span className="muted">{rows.length} of {Object.keys(stations).length} stations</span>
        </div>
      </section>
      <div className="invwrap glass">
        <table>
          <thead>
            <tr>{COLS.map(([k, label]) => (
              <th key={k} onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? -s.dir : 1 }))}>{label}{sort.key === k ? (sort.dir > 0 ? ' ▲' : ' ▼') : ''}</th>
            ))}</tr>
          </thead>
          <tbody>
            {rows.map((s, i) => (
              <tr key={s.boxId} className="rowin" style={{ '--i': Math.min(i, 24) }} onClick={() => onOpen(s.boxId)} title="Show on the floor plan">
                {COLS.map(([k]) => (
                  <td key={k}>{k === 'status' ? <span className={`pill ${s.status}`}>{STATUS_LABEL[s.status || 'active']}</span> : k === 'unit' ? unitText(s) : s[k]}</td>
                ))}
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={COLS.length} className="muted">No stations match.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
