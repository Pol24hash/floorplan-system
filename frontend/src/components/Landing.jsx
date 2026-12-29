import Reveal, { SplitText } from './Reveal.jsx';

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
        <Reveal as="span" className="eyebrow">IT assets · floor plans · inventory</Reveal>
        <h1>
          <SplitText text="Most inventories live in spreadsheets." /><br />
          <SplitText className="dim" delay={400} text="Ours lives on your floor plan." />
        </h1>
        <Reveal as="p" delay={600}>Know every desk, every device and every change, for the whole office, in one place.</Reveal>
        <Reveal className="cta" delay={750}>
          <button className="btn-primary" onClick={onLogin}>Login on the IT</button>
          <a className="btn-ghost" href="#products">See what&apos;s inside</a>
        </Reveal>
      </section>

      <Reveal as="section" id="loop" className="lp-sec">
        <span className="eyebrow">The IT loop</span>
        <h2><SplitText text="Why the loop matters" /></h2>
        <p className="lead">A self-updating record of your equipment that stays accurate because it is used every day.</p>
        <div className="lp-loop">
          <svg viewBox="0 0 300 300" className="loop" aria-hidden="true">
            <g className="orbit">
              <circle cx="150" cy="150" r="102" fill="none" stroke="#8b5cf6" strokeOpacity=".55" strokeWidth="2" strokeDasharray="3 7" />
              {NODES.map(([x, y], i) => (
                <g key={i} className="node">
                  <circle cx={x} cy={y} r="22" fill="#171233" stroke="#8b5cf6" strokeWidth="1.5" />
                  <text x={x} y={y + 5} textAnchor="middle" fill="#fff" fontSize="15" fontWeight="700">{i + 1}</text>
                </g>
              ))}
            </g>
            <text x="150" y="146" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="700">Smarter</text>
            <text x="150" y="164" textAnchor="middle" fill="#a79fd8" fontSize="14">IT upkeep</text>
          </svg>
          <ol className="steps">
            {STEPS.map(([t, d], i) => <Reveal as="li" key={t} className="glass" delay={i * 110}><b>{i + 1}</b><h3>{t}</h3><p>{d}</p></Reveal>)}
          </ol>
        </div>
      </Reveal>

      <section className="lp-sec">
        <div className="compare">
          <Reveal className="glass"><h3>Spreadsheets today</h3><ol><li>Type it into Excel</li><li>Lose track of what changed</li><li>Hope it is still up to date</li></ol></Reveal>
          <Reveal className="glass hot" delay={140}><h3>Workstation inventory</h3><ol><li>Map every desk</li><li>Register each asset</li><li>Log every change</li><li>Report in one click</li></ol></Reveal>
        </div>
        <h2 className="center"><SplitText text="The goal was never a list. It was a floor you can trust." /></h2>
      </section>

      <Reveal as="section" id="products" className="lp-sec">
        <span className="eyebrow">What&apos;s inside</span>
        <h2><SplitText text="Everything IT needs to know about the floor" /></h2>
        <div className="tiles">
          <Reveal as="article" className="glass tile"><h3>Floor plans</h3><p>An interactive map of the office. Zoom to a project, color boxes by team leader or client, filter by status, and mark dead ports.</p></Reveal>
          <Reveal as="article" className="glass tile" delay={110}><h3>Asset inventory</h3><p>One record per workstation: MAC, IP, hostname, asset tag, serial number, OS, warranty, monitor and peripherals.</p></Reveal>
          <Reveal as="article" className="glass tile" delay={220}><h3>Dashboard &amp; reports</h3><p>Counts by project, team leader and client, open follow-ups, warranties ending soon, plus Excel and print-ready PDF.</p></Reveal>
        </div>
      </Reveal>

      <Reveal as="section" className="lp-sec">
        <span className="eyebrow">Capabilities</span>
        <h2><SplitText text="Built for the IT team." /></h2>
        <div className="tiles">
          <Reveal as="article" className="glass tile"><b className="big">3 roles</b><h3>Access you control</h3><p>Admins, editors and view-only accounts, each with their own login.</p></Reveal>
          <Reveal as="article" className="glass tile" delay={110}><b className="big">Every change</b><h3>Full history</h3><p>See who changed an IP, a status or a remark, and when.</p></Reveal>
          <Reveal as="article" className="glass tile" delay={220}><b className="big">1 click</b><h3>Excel &amp; PDF</h3><p>Export the inventory or print the floor plan for a meeting.</p></Reveal>
        </div>
      </Reveal>

      <section className="lp-sec lp-cta">
        <h2>
          <SplitText text="Something broken at a desk?" /><br />
          <SplitText className="dim" delay={300} text="Log it where the desk is." />
        </h2>
        <Reveal delay={500}><button className="btn-primary" onClick={onLogin}>Login on the IT</button></Reveal>
      </section>

      <footer className="lp-foot">
        <span>© {new Date().getFullYear()} Workstation inventory</span>
        <span>Internal use for the IT team only</span>
      </footer>
    </div>
  );
}
