import { useEffect, useMemo, useRef, useState } from 'react';
import FloorPlan from './components/FloorPlan.jsx';
import StationPanel from './components/StationPanel.jsx';
import StationModal from './components/StationModal.jsx';
import { api } from './api/stations.js';
import { projectsApi } from './api/projects.js';
import { setCode } from './api/auth.js';
import Login from './components/Login.jsx';
import BoxModal from './components/BoxModal.jsx';
import { boxesApi } from './api/boxes.js';
import BulkPanel from './components/BulkPanel.jsx';
import { optionsApi } from './api/options.js';
import { SEATS } from './data/layout.js';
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
  const [boxes, setBoxes] = useState([]);        // boxes added on top of the Excel layout
  const [hidden, setHidden] = useState([]);    // original boxes that were deleted
  const [options, setOptions] = useState({ team_leader: [], client: [] });
  const [addMode, setAddMode] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [picked, setPicked] = useState([]);      // ids of the selected boxes
  const [pending, setPending] = useState(null);  // spot chosen for a new box
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape' && !pending) { setAddMode(false); setSelectMode(false); setPicked([]); } };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [pending]);

  const [locked, setLocked] = useState(false);
  const load = async () => {
    try { setStations(await api.list()); setProjects(await projectsApi.list()); setBoxes(await boxesApi.list().catch(() => [])); setHidden(await boxesApi.hidden().catch(() => []));
      setOptions({ team_leader: await optionsApi.list('team_leader').catch(() => []), client: await optionsApi.list('client').catch(() => []) });
      setLocked(false); setError(''); return ''; }
    catch (e) {
      if (e.status === 401) { setLocked(true); return 'Wrong access code. Try again.'; }
      const msg = `Server problem: ${e.message}`;
      setError(msg);
      return msg;
    }
  };
  useEffect(() => { load(); }, []);


  const dups = useMemo(() => findDuplicates(stations), [stations]);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return new Set();
    return new Set(Object.values(stations).filter((s) => [s.workstationNo, s.project, s.teamLeader, s.client, s.ip, s.mac, s.specs, ({ dead: 'dead port', unused: 'not used' }[s.status] || '')].some((v) => (v || '').toLowerCase().includes(q))).map((s) => s.boxId));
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
  const suggestId = () => {
    const nums = [...SEATS.map((s) => s.id), ...boxes.map((b) => b.id)].map(Number).filter((n) => Number.isFinite(n) && n < 1000);
    return String(Math.max(0, ...nums) + 1);
  };
  const saveBox = async (id) => {
    if (!id) throw new Error('Enter a box number.');
    if (SEATS.some((s) => s.id === id && !hidden.includes(id)) || boxes.some((b) => b.id === id)) throw new Error('That box number already exists.');
    const box = await boxesApi.add({ id, x: pending.x, y: pending.y });
    setBoxes((b) => [...b, box]);
    setPending(null);
  };
  const removeBox = async (id) => {
    if (!confirm(`Delete box ${id}? Its station info and remark logs will be deleted too.`)) return;
    try {
      await boxesApi.remove(id);
      if (boxes.some((b) => b.id === id)) setBoxes((b) => b.filter((x) => x.id !== id));
      else setHidden((h) => [...h, id]);
      setStations(({ [id]: _, ...rest }) => rest);
      close();
    } catch (e) { setError(e.message); }
  };
  const addOption = async (kind, name) => {
    const list = await optionsApi.add(kind, name);
    setOptions((o) => ({ ...o, [kind]: list }));
    return list;
  };
  const pickedSet = new Set(picked);
  const toggleSelect = () => { close(); setAddMode(false); setPicked([]); setSelectMode((v) => !v); };
  const bulkApply = async (changes) => {
    const list = await api.bulk(picked, changes);
    setStations((p) => ({ ...p, ...Object.fromEntries(list.map((s) => [s.boxId, s])) }));
    return `Updated ${list.length} of ${picked.length} boxes.` + (list.length < picked.length ? ' Boxes without a station were skipped.' : '');
  };
  const bulkDelete = async () => {
    if (!confirm(`Delete ${picked.length} boxes? Their station info and remark logs will be deleted too.`)) return;
    try {
      await boxesApi.bulkDelete(picked);
      const own = new Set(boxes.map((b) => b.id));
      setBoxes((b) => b.filter((x) => !picked.includes(x.id)));
      setHidden((h) => [...h, ...picked.filter((id) => !own.has(id))]);
      setStations((s) => Object.fromEntries(Object.entries(s).filter(([id]) => !picked.includes(id))));
      setPicked([]);
    } catch (e) { setError(e.message); }
  };
  const count = Object.keys(stations).length;
  const dead = Object.values(stations).filter((s) => s.status === 'dead').length;
  const unused = Object.values(stations).filter((s) => s.status === 'unused').length;

  if (locked) return <Login onSubmit={async (c) => { setCode(c); return load(); }} />;

  return (
    <div className="app">
      <header className="top">
        <h1>Workstation inventory</h1>
        <span className="muted">{count - dead - unused} stations{unused ? ` • ${unused} not used` : ''}{dead ? ` • ${dead} dead ports` : ''}</span>
        <span className="grow" />
        <input className="search" placeholder="Search no., project, IP, MAC, specs" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button className={selectMode ? 'primary' : ''} onClick={toggleSelect}>{selectMode ? 'Done selecting' : 'Select multiple'}</button>
        <button className={addMode ? 'primary' : ''} onClick={() => { close(); setSelectMode(false); setPicked([]); setAddMode(!addMode); }}>{addMode ? 'Done adding boxes' : '+ Add box'}</button>
        <button onClick={() => downloadCSV(stations)} disabled={!count}>Export CSV</button>
      </header>
      {error && <p className="banner">{error}</p>}
      <main>
        <FloorPlan stations={stations} selected={active} matches={matches} dups={dups}
          onSelect={pin} onOpen={(id) => { pin(id); setModal(id); }} onHover={hover} onLeave={leave} onBackground={close}
          boxes={boxes} hidden={hidden} addMode={addMode}
          selectMode={selectMode} picked={pickedSet}
          onToggle={(id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))}
          onPickMany={(ids) => setPicked((p) => [...new Set([...p, ...ids])])} onPlace={(x, y) => setPending({ x, y })} />
        {selectMode && picked.length > 0 && (
          <div className="popup">
            <BulkPanel count={picked.length} options={options} onAddOption={addOption}
              onApply={bulkApply} onDelete={bulkDelete} onClear={() => setPicked([])} />
          </div>
        )}
        {active && (
          <div className="popup" onMouseEnter={keepOpen} onMouseLeave={leave}>
            <StationPanel boxId={active} station={stations[active]} isDup={dups.has(active)}
              onEdit={(id) => { pin(id); setModal(id); }} onChange={put} onClose={close}
              custom={boxes.some((b) => b.id === active)} onRemoveBox={removeBox}
              onSave={(id, d) => save(id, d).catch((e) => setError(e.message))} />
          </div>
        )}
      </main>
      {pending && <BoxModal suggest={suggestId()} onSave={saveBox} onClose={() => setPending(null)} />}
      {modal && <StationModal key={modal} boxId={modal} station={stations[modal]} projects={projects} onAddProject={addProject} options={options} onAddOption={addOption} onSave={save} onRemove={remove} onClose={() => setModal(null)} />}
    </div>
  );
}
