const STEPS = [
  ['Map the floor', 'Every desk is a box on your real floor plan, so nothing is guesswork.'],
  ['Register assets', 'MAC, IP, hostname, asset tag, warranty and specs for each workstation.'],
  ['Track every change', 'Dated remark logs, follow-ups and a full history of who changed what.'],
  ['Resolve issues', 'Mark dead ports and unused desks, then see them at a glance.'],
];
const NODES = [[150, 48], [252, 150], [150, 252], [48, 150]];

export default function Landing({ onLogin }) {
  return (
    <div className="landing space">
      <div className="ring" />
      <header className="lp-top">
        <div className="lp-logo"><i />Workstation inventory</div>
        <nav><a href="#loop">How it works</a><a href="#products">What&apos;s inside</a></nav>
        <button className="btn-primary" onClick={onLogin}>Login on the IT</button>
      </header>

      <section className="lp-hero">
        <span className="eyebrow">IT assets · floor plans · inventory</span>
        <h1>Most inventories live in spreadsheets.<br /><span className="dim">Ours lives on your floor plan.</span></h1>
        <p>Know every desk, every device and every change, for the whole office, in one place.</p>
        <div className="cta">
          <button className="btn-primary" onClick={onLogin}>Login on the IT</button>
          <a className="btn-ghost" href="#products">See what&apos;s inside</a>
        </div>
      </section>

      <section id="loop" className="lp-sec">
        <span className="eyebrow">The IT loop</span>
        <h2>Why the loop matters</h2>
        <p className="lead">A self-updating record of your equipment that stays accurate because it is used every day.</p>
        <div className="lp-loop">
          <svg viewBox="0 0 300 300" className="loop" aria-hidden="true">
            <circle cx="150" cy="150" r="102" fill="none" stroke="#8b5cf6" strokeOpacity=".55" strokeWidth="2" strokeDasharray="3 7" />
            {NODES.map(([x, y], i) => (
              <g key={i}>
                <circle cx={x} cy={y} r="22" fill="#171233" stroke="#8b5cf6" strokeWidth="1.5" />
                <text x={x} y={y + 5} textAnchor="middle" fill="#fff" fontSize="15" fontWeight="700">{i + 1}</text>
              </g>
            ))}
            <text x="150" y="146" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="700">Smarter</text>
            <text x="150" y="164" textAnchor="middle" fill="#a79fd8" fontSize="14">IT upkeep</text>
          </svg>
          <ol className="steps">
            {STEPS.map(([t, d], i) => <li key={t} className="glass"><b>{i + 1}</b><h3>{t}</h3><p>{d}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="lp-sec">
        <div className="compare">
          <div className="glass"><h3>Spreadsheets today</h3><ol><li>Type it into Excel</li><li>Lose track of what changed</li><li>Hope it is still up to date</li></ol></div>
          <div className="glass hot"><h3>Workstation inventory</h3><ol><li>Map every desk</li><li>Register each asset</li><li>Log every change</li><li>Report in one click</li></ol></div>
        </div>
        <h2 className="center">The goal was never a list. It was a floor you can trust.</h2>
      </section>

      <section id="products" className="lp-sec">
        <span className="eyebrow">What&apos;s inside</span>
        <h2>Everything IT needs to know about the floor</h2>
        <div className="tiles">
          <article className="glass tile"><h3>Floor plans</h3><p>An interactive map of the office. Zoom to a project, color boxes by team leader or client, filter by status, and mark dead ports.</p></article>
          <article className="glass tile"><h3>Asset inventory</h3><p>One record per workstation: MAC, IP, hostname, asset tag, serial number, OS, warranty, monitor and peripherals.</p></article>
          <article className="glass tile"><h3>Dashboard &amp; reports</h3><p>Counts by project, team leader and client, open follow-ups, warranties ending soon, plus Excel and print-ready PDF.</p></article>
        </div>
      </section>

      <section className="lp-sec">
        <span className="eyebrow">Capabilities</span>
        <h2>Built for the IT team.</h2>
        <div className="tiles">
          <article className="glass tile"><b className="big">3 roles</b><h3>Access you control</h3><p>Admins, editors and view-only accounts, each with their own login.</p></article>
          <article className="glass tile"><b className="big">Every change</b><h3>Full history</h3><p>See who changed an IP, a status or a remark, and when.</p></article>
          <article className="glass tile"><b className="big">1 click</b><h3>Excel &amp; PDF</h3><p>Export the inventory or print the floor plan for a meeting.</p></article>
        </div>
      </section>

      <section className="lp-sec lp-cta">
        <h2>Something broken at a desk?<br /><span className="dim">Log it where the desk is.</span></h2>
        <button className="btn-primary" onClick={onLogin}>Login on the IT</button>
      </section>

      <footer className="lp-foot">
        <span>© {new Date().getFullYear()} Workstation inventory</span>
        <span>Internal use for the IT team only</span>
      </footer>
    </div>
  );
}
