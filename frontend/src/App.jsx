import { useEffect, useMemo, useRef, useState } from 'react';
import FloorPlan from './components/FloorPlan.jsx';
import StationPanel from './components/StationPanel.jsx';
import StationModal from './components/StationModal.jsx';
import { api } from './api/stations.js';
import { projectsApi } from './api/projects.js';
import { findDuplicates, downloadCSV } from './utils/stations.js';

export default function App() {
  const [stations, setStations] = useState({});
  const [active, setActive] = useState(null);   // box shown in the popup
  const [pinned, setPinned] = useState(false);   // true after a click: popup stays open
  const timers = useRef({});
  const [modal, setModal] = useState(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [projects, setProjects] = useState([]);

  useEffect(() => { api.list().then(setStations).catch(() => setError('Cannot reach the server. Start the backend (npm run dev in /backend).')); }, []);

  useEffect(() => { projectsApi.list().then(setProjects).catch(() => {}); }, []);

  const dups = useMemo(() => findDuplicates(stations), [stations]);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return new Set();
    return new Set(Object.values(stations).filter((s) => [s.workstationNo, s.project, s.ip, s.mac, s.specs].some((v) => (v || '').toLowerCase().includes(q))).map((s) => s.boxId));
  }, [stations, query]);

  const put = (s) => setStations((p) => ({ ...p, [s.boxId]: s }));
  const save = async (id, data) => put(await api.save(id, data));
  const remove = async (id) => { await api.remove(id); setStations(({ [id]: _, ...rest }) => rest); };
  const addProject = async (name) => { const list = await projectsApi.add(name); setProjects(list); return list; };
  const clear = () => { clearTimeout(timers.current.open); clearTimeout(timers.current.close); };
  const hover = (id) => { clear(); if (!pinned) timers.current.open = setTimeout(() => setActive(id), 250); };
  const leave = () => { clearTimeout(timers.current.open); if (!pinned) timers.current.close = setTimeout(() => setActive(null), 300); };
  const keepOpen = () => clearTimeout(timers.current.close);
  const pin = (id) => { clear(); setPinned(true); setActive(id); };
  const close = () => { clear(); setPinned(false); setActive(null); };
  const count = Object.keys(stations).length;

  return (
    <div className="app">
      <header className="top">
        <h1>Workstation inventory</h1>
        <span className="muted">{count} stations</span>
        <span className="grow" />
        <input className="search" placeholder="Search no., project, IP, MAC, specs" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button onClick={() => downloadCSV(stations)} disabled={!count}>Export CSV</button>
      </header>
      {error && <p className="banner">{error}</p>}
      <main>
        <FloorPlan stations={stations} selected={active} matches={matches} dups={dups}
          onSelect={pin} onOpen={(id) => { pin(id); setModal(id); }} onHover={hover} onLeave={leave} onBackground={close} />
        {active && (
          <div className="popup" onMouseEnter={keepOpen} onMouseLeave={leave}>
            <StationPanel boxId={active} station={stations[active]} isDup={dups.has(active)}
              onEdit={(id) => { pin(id); setModal(id); }} onChange={put} onClose={close} />
          </div>
        )}
      </main>
      {modal && <StationModal key={modal} boxId={modal} station={stations[modal]} projects={projects} onAddProject={addProject} onSave={save} onRemove={remove} onClose={() => setModal(null)} />}
    </div>
  );
}
