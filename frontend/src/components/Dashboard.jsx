import { STATUS_LABEL, STATUS_COLOR, CATEGORY_LABEL, warrantyState, deployIndex, stationsOf } from '../utils/stations.js';
import HistoryList from './HistoryList.jsx';
import Reveal, { SplitText, CountUp } from './Reveal.jsx';

function Group({ title, field, rows, total, onDrill, delay = 0 }) {
  return (
    <Reveal delay={delay}>
      <section className="card">
        <h3>{title}</h3>
        {rows.length === 0 && <p className="muted">No data yet.</p>}
        {rows.map((r) => (
          <div key={r.label} className="rowbar" onClick={() => r.value && onDrill(field, r.value)} title={r.value ? 'Show on the floor plan' : ''}>
            <span>{r.label}</span><b>{r.count}</b>
            <div className="bar"><i style={{ '--w': `${(r.count / Math.max(total, 1)) * 100}%`, background: r.color }} /></div>
          </div>
        ))}
      </section>
    </Reveal>
  );
}

export default function Dashboard({ stations, units = [], user, onDrill, onGo }) {
  const list = Object.values(stations);
  const total = list.length;
  const idx = deployIndex(stations);
  const deployedUnits = units.filter((u) => stationsOf(u, idx).length).length;
  const n = (k) => list.filter((s) => s.status === k).length;
  const open = list.flatMap((s) => s.remarks.filter((m) => m.status === 'open').map((m) => ({ ...m, box: s.boxId, ws: s.workstationNo })));
  const warranty = list.filter((s) => warrantyState(s.warrantyDate)).sort((a, b) => a.warrantyDate.localeCompare(b.warrantyDate));

  const group = (field) => {
    const m = {};
    list.forEach((s) => { const v = s[field] || ''; m[v] = (m[v] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([v, count]) => ({ label: v || 'Not set', value: v, count }));
  };
  const statusRows = Object.keys(STATUS_LABEL).map((k) => ({ label: STATUS_LABEL[k], value: k, count: n(k), color: STATUS_COLOR[k] }));
  const stats = [[total, 'Stations'], [n('active'), 'In use'], [n('unused'), 'Not used'], [n('dead'), 'Dead ports'], [open.length, 'Open follow-ups'], [warranty.length, 'Warranty ending / expired'], [units.length, 'System units'], [deployedUnits, 'Units deployed'], [units.length - deployedUnits, 'Units in stock']];
  const tiles = [
    ['plan', 'Floor plans', 'The interactive office map: zoom to a project, color by team leader or client, filter by status.', 'Open →'],
    ['units', 'System units', `${units.length} units by serial number and brand, and where each one is deployed.`, 'Open →'],
    ['inv', 'Asset inventory', `${total} stations with MAC, IP, hostname, asset tag and warranty in one searchable table.`, 'Open →'],
    ['recent', 'Reports & history', 'Open follow-ups, warranties ending soon and every change that was made.', 'See below →'],
  ];

  return (
    <div className="dash space">
      <div className="ring" />
      <section className="dhero">
        <Reveal as="span" className="eyebrow">IT overview</Reveal>
        <h1>
          <SplitText text={`Welcome back${user ? `, ${user.username}` : ''}.`} /><br />
          <SplitText className="dim" delay={350} text="Here is your floor at a glance." />
        </h1>
        <Reveal as="p" delay={500}>Assets, floor plans and inventory for the whole office, in one place.</Reveal>
        <Reveal className="cta" delay={650}>
          <button className="btn-primary" onClick={() => onGo('plan')}>Open floor plan</button>
          <button className="btn-ghost" onClick={() => onGo('inv')}>View inventory</button>
          <button className="btn-ghost noprint" onClick={() => window.print()}>Print report</button>
        </Reveal>
      </section>

      <section className="bigstats">
        {stats.map(([v, label], i) => (
          <Reveal key={label} delay={(i % 6) * 70}>
            <div className="glass stat"><b className={label === 'Dead ports' && v ? 'bad' : ''}><CountUp value={v} /></b>{label}</div>
          </Reveal>
        ))}
      </section>

      <section className="dsec noprint">
        <h2><SplitText text="Explore" /></h2>
        <div className="tiles">
          {tiles.map(([key, title, text, more], i) => (
            <Reveal key={key} delay={i * 90}>
              <article className="glass tile click" onClick={() => (key === 'recent' ? document.getElementById('recent')?.scrollIntoView({ behavior: 'smooth' }) : onGo(key))}>
                <h3>{title}</h3><p>{text}</p><span className="more">{more}</span>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="dsec">
        <h2><SplitText text="Breakdown" /></h2>
        <div className="dgrid">
          <Group title="By status" field="status" rows={statusRows} total={total} onDrill={onDrill} />
          <Group title="By project" field="project" rows={group('project')} total={total} onDrill={onDrill} delay={90} />
          <Group title="By team leader" field="teamLeader" rows={group('teamLeader')} total={total} onDrill={onDrill} delay={180} />
          <Group title="By client" field="client" rows={group('client')} total={total} onDrill={onDrill} />
          <Reveal delay={90}>
            <section className="card">
              <h3>Open follow-ups</h3>
              {open.length === 0 && <p className="muted">Nothing open.</p>}
              <ul className="hist">
                {open.slice(0, 15).map((m) => (
                  <li key={m.id}><b>{m.ws}</b> · box {m.box} <span className="tag">{CATEGORY_LABEL[m.category]}</span><div>{m.text}</div><small>{m.author || ''} {m.date}</small></li>
                ))}
              </ul>
            </section>
          </Reveal>
          <Reveal delay={180}>
            <section className="card">
              <h3>Warranty (ending within 60 days or expired)</h3>
              {warranty.length === 0 && <p className="muted">Nothing to show.</p>}
              <ul className="hist">
                {warranty.map((s) => (
                  <li key={s.boxId}><b>{s.workstationNo}</b> · box {s.boxId}<div>{s.warrantyDate} {warrantyState(s.warrantyDate) === 'expired' ? '(expired)' : '(ending soon)'}</div></li>
                ))}
              </ul>
            </section>
          </Reveal>
        </div>
      </section>

      <section id="recent" className="dsec noprint">
        <h2><SplitText text="Recent changes" /></h2>
        <Reveal><div className="card"><HistoryList limit={40} /></div></Reveal>
      </section>
    </div>
  );
}
