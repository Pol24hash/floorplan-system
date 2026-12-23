import { STATUS_LABEL, STATUS_COLOR, CATEGORY_LABEL, warrantyState } from '../utils/stations.js';
import HistoryList from './HistoryList.jsx';

function Group({ title, field, rows, total, onDrill }) {
  return (
    <section className="card">
      <h3>{title}</h3>
      {rows.length === 0 && <p className="muted">No data yet.</p>}
      {rows.map((r) => (
        <div key={r.label} className="rowbar" onClick={() => r.value && onDrill(field, r.value)} title={r.value ? 'Show on the floor plan' : ''}>
          <span>{r.label}</span><b>{r.count}</b>
          <div className="bar"><i style={{ width: `${(r.count / Math.max(total, 1)) * 100}%`, background: r.color }} /></div>
        </div>
      ))}
    </section>
  );
}

export default function Dashboard({ stations, onDrill }) {
  const list = Object.values(stations);
  const total = list.length;
  const n = (k) => list.filter((s) => s.status === k).length;
  const open = list.flatMap((s) => s.remarks.filter((m) => m.status === 'open').map((m) => ({ ...m, box: s.boxId, ws: s.workstationNo })));
  const warranty = list.filter((s) => warrantyState(s.warrantyDate)).sort((a, b) => a.warrantyDate.localeCompare(b.warrantyDate));

  const group = (field) => {
    const m = {};
    list.forEach((s) => { const v = s[field] || ''; m[v] = (m[v] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([v, count]) => ({ label: v || 'Not set', value: v, count }));
  };
  const statusRows = Object.keys(STATUS_LABEL).map((k) => ({ label: STATUS_LABEL[k], value: k, count: n(k), color: STATUS_COLOR[k] }));

  return (
    <div className="dash">
      <section className="card wide-card">
        <div className="row" style={{ marginTop: 0 }}>
          <h3 style={{ margin: 0 }}>Overview</h3><span className="grow" />
          <button className="noprint" onClick={() => window.print()}>Print report</button>
        </div>
        <div className="stats">
          <div className="stat"><b>{total}</b>Stations</div>
          <div className="stat"><b>{n('active')}</b>In use</div>
          <div className="stat"><b>{n('unused')}</b>Not used</div>
          <div className="stat"><b style={{ color: 'var(--warn)' }}>{n('dead')}</b>Dead ports</div>
          <div className="stat"><b>{open.length}</b>Open follow-ups</div>
          <div className="stat"><b>{warranty.length}</b>Warranty ending / expired</div>
        </div>
      </section>
      <Group title="By status" field="status" rows={statusRows} total={total} onDrill={onDrill} />
      <Group title="By project" field="project" rows={group('project')} total={total} onDrill={onDrill} />
      <Group title="By team leader" field="teamLeader" rows={group('teamLeader')} total={total} onDrill={onDrill} />
      <Group title="By client" field="client" rows={group('client')} total={total} onDrill={onDrill} />
      <section className="card">
        <h3>Open follow-ups</h3>
        {open.length === 0 && <p className="muted">Nothing open.</p>}
        <ul className="hist">
          {open.slice(0, 15).map((m) => (
            <li key={m.id}><b>{m.ws}</b> · box {m.box} <span className="tag">{CATEGORY_LABEL[m.category]}</span><div>{m.text}</div><small>{m.author || ''} {m.date}</small></li>
          ))}
        </ul>
      </section>
      <section className="card">
        <h3>Warranty (ending within 60 days or expired)</h3>
        {warranty.length === 0 && <p className="muted">Nothing to show.</p>}
        <ul className="hist">
          {warranty.map((s) => (
            <li key={s.boxId}><b>{s.workstationNo}</b> · box {s.boxId}<div>{s.warrantyDate} {warrantyState(s.warrantyDate) === 'expired' ? '(expired)' : '(ending soon)'}</div></li>
          ))}
        </ul>
      </section>
      <section className="card wide-card noprint">
        <h3>Recent changes</h3>
        <HistoryList limit={40} />
      </section>
    </div>
  );
}
