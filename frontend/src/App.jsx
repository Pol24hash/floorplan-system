import { useEffect, useMemo, useRef, useState } from 'react';
import FloorPlan from './components/FloorPlan.jsx';
import StationPanel from './components/StationPanel.jsx';
import StationModal from './components/StationModal.jsx';
import Login from './components/Login.jsx';
import AccountModal from './components/AccountModal.jsx';
import Dashboard from './components/Dashboard.jsx';
import Landing from './components/Landing.jsx';
import Inventory from './components/Inventory.jsx';
import Units from './components/Units.jsx';
import ViewBar, { COLOR_FIELDS } from './components/ViewBar.jsx';
import BoxModal from './components/BoxModal.jsx';
import BulkPanel from './components/BulkPanel.jsx';
import ZoneModal from './components/ZoneModal.jsx';
import ZonePanel from './components/ZonePanel.jsx';
import { api } from './api/stations.js';
import { projectsApi } from './api/projects.js';
import { boxesApi } from './api/boxes.js';
import { zonesApi } from './api/zones.js';
import { unitsApi } from './api/units.js';
import { optionsApi } from './api/options.js';
import { getToken, getUser, clearSession } from './api/auth.js';
import { SEATS, CW, CH } from './data/layout.js';
import { findDuplicates, colorize, matchesFilters, STATUS_LABEL, downloadCSV, downloadXlsx, deployIndex, stationsOf } from './utils/stations.js';

const NO_FILTERS = { project: '', teamLeader: '', client: '', status: '' };
const TITLES = { dash: 'Dashboard', plan: 'Floor plan', inv: 'Workstation inventory', units: 'System units' };
const NAV = [['dash', 'Dashboard', '▦'], ['plan', 'Floor plan', '◫'], ['inv', 'Workstation inventory', '☰'], ['units', 'System units', '▣']];

export default function App() {
  const [user, setUser] = useState(getUser());
  const [locked, setLocked] = useState(!getToken());
  const [showLogin, setShowLogin] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [view, setView] = useState('dash');          // 'dash' | 'plan' | 'inv'
  const [colorBy, setColorBy] = useState('status');
  const [filters, setFilters] = useState(NO_FILTERS);
  const [viewOpen, setViewOpen] = useState(false);
  const [stations, setStations] = useState({});
  const [active, setActive] = useState(null);   // box shown in the popup
  const [pinned, setPinned] = useState(false);   // true after a click: popup stays open
  const timers = useRef({});
  const [modal, setModal] = useState(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [projects, setProjects] = useState([]);
  const [boxes, setBoxes] = useState([]);        // boxes added on top of the Excel layout
  const [hidden, setHidden] = useState([]);      // original boxes that were deleted
  const [options, setOptions] = useState({ team_leader: [], client: [], brand: [], spec: [] });
  const [units, setUnits] = useState([]);      // system units (PCs) and where they are deployed
  const [addMode, setAddMode] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [flyTo, setFlyTo] = useState(null);       // a box the floor plan should glide to
  const [zones, setZones] = useState([]);              // invisible project areas
  const [zoneMode, setZoneMode] = useState(false);     // true while drawing / editing project areas
  const [selectedZone, setSelectedZone] = useState(null);
  const [pendingZone, setPendingZone] = useState(null); // rectangle waiting for a project
  const [focus, setFocus] = useState(null);            // project currently zoomed in
  const [picked, setPicked] = useState([]);      // ids of the selected boxes
  const [pending, setPending] = useState(null);  // spot chosen for a new box
  const canEdit = !!user && user.role !== 'viewer';

  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape' && !pending && !pendingZone) { setAddMode(false); setSelectMode(false); setPicked([]); setZoneMode(false); setSelectedZone(null); setFocus(null); } };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [pending, pendingZone]);

  const load = async () => {
    try {
      setStations(await api.list()); setProjects(await projectsApi.list());
      setBoxes(await boxesApi.list().catch(() => [])); setHidden(await boxesApi.hidden().catch(() => [])); setZones(await zonesApi.list().catch(() => [])); setUnits(await unitsApi.list().catch(() => []));
      setOptions({ team_leader: await optionsApi.list('team_leader').catch(() => []), client: await optionsApi.list('client').catch(() => []), brand: await optionsApi.list('brand').catch(() => []), spec: await optionsApi.list('spec').catch(() => []) });
      setLocked(false); setError(''); return '';
    } catch (e) {
      if (e.status === 401) { clearSession(); setUser(null); setLocked(true); return 'Please log in.'; }
      const msg = `Server problem: ${e.message}`;
      setError(msg);
      return msg;
    }
  };
  useEffect(() => { if (getToken()) load(); }, []);

  const dups = useMemo(() => findDuplicates(stations), [stations]);
  const { colors, legend } = useMemo(() => colorize(stations, colorBy), [stations, colorBy]);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return new Set();
    return new Set(Object.values(stations).filter((s) => [s.workstationNo, s.project, s.teamLeader, s.client, s.ip, s.mac, s.hostname, s.assetTag, s.serialNo, s.specs, STATUS_LABEL[s.status]].some((v) => (v || '').toLowerCase().includes(q))).map((s) => s.boxId));
  }, [stations, query]);

  const put = (s) => setStations((p) => ({ ...p, [s.boxId]: s }));
  const save = async (id, data) => {
    put(await api.save(id, data));
    unitsApi.list().then(setUnits).catch(() => {}); // the server adds the workstation's MAC / serial to the units list
  };
  const remove = async (id) => { await api.remove(id); setStations(({ [id]: _, ...rest }) => rest); };
  const addProject = async (name) => { const list = await projectsApi.add(name); setProjects(list); return list; };
  const clear = () => { clearTimeout(timers.current.open); clearTimeout(timers.current.close); };
  const hover = (id) => { clear(); if (!pinned) timers.current.open = setTimeout(() => setActive(id), 250); };
  const leave = () => { clearTimeout(timers.current.open); if (!pinned) timers.current.close = setTimeout(() => setActive(null), 300); };
  const keepOpen = () => clearTimeout(timers.current.close);
  const pin = (id) => { clear(); setPinned(true); setActive(id); };
  const close = () => { clear(); setPinned(false); setActive(null); };
  const logout = () => { clearSession(); setUser(null); setLocked(true); setStations({}); setAccountOpen(false); close(); };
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
      setUnits((l) => l.map((u) => (u.boxId === id ? { ...u, boxId: null } : u)));
      close();
    } catch (e) { setError(e.message); }
  };
  const addOption = async (kind, name) => {
    const list = await optionsApi.add(kind, name);
    setOptions((o) => ({ ...o, [kind]: list }));
    return list;
  };
  const pickedSet = new Set(picked);
  const toggleSelect = () => { close(); setAddMode(false); setZoneMode(false); setPicked([]); setSelectMode((v) => !v); };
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
      setUnits((l) => l.map((u) => (picked.includes(u.boxId) ? { ...u, boxId: null } : u)));
      setPicked([]);
    } catch (e) { setError(e.message); }
  };
  // ---- project areas ----
  const layoutBoxes = [...SEATS.filter((s) => !hidden.includes(s.id)), ...boxes.map((b) => ({ id: b.id, x: b.x, y: b.y, w: CW, h: CH }))];
  const inside = (z) => layoutBoxes.filter((s) => {
    const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
    return cx >= z.x && cx <= z.x + z.w && cy >= z.y && cy <= z.y + z.h;
  }).map((s) => s.id);
  const zone = zones.find((z) => z.id === selectedZone);
  const zoneProjects = [...new Set(zones.map((z) => z.project))].sort();
  const toggleZones = () => { close(); setAddMode(false); setSelectMode(false); setPicked([]); setFocus(null); setSelectedZone(null); setZoneMode((v) => !v); };
  const saveZone = async (project) => {
    const z = await zonesApi.add({ project, ...pendingZone });
    setZones((l) => [...l, z]);
    setPendingZone(null);
    setSelectedZone(z.id);
  };
  const changeZoneProject = async (id, project) => {
    const z = await zonesApi.update(id, { project });
    setZones((l) => l.map((x) => (x.id === id ? z : x)));
  };
  const deleteZone = async (id) => {
    if (!confirm('Delete this project area? The stations are not affected.')) return;
    try {
      const z = zones.find((x) => x.id === id);
      await zonesApi.remove(id);
      setZones((l) => l.filter((x) => x.id !== id));
      setSelectedZone(null);
      if (focus === z.project && !zones.some((x) => x.id !== id && x.project === focus)) setFocus(null);
    } catch (e) { setError(e.message); }
  };
  const applyProjectInside = async (z) => {
    const ids = inside(z).filter((id) => stations[id]);
    if (!ids.length) return 'There are no stations inside this area yet.';
    const list = await api.bulk(ids, { project: z.project });
    setStations((p) => ({ ...p, ...Object.fromEntries(list.map((s) => [s.boxId, s])) }));
    return `Project "${z.project}" set on ${list.length} stations.`;
  };

  // ---- colors, filters, exports ----
  const count = Object.keys(stations).length;
  const dead = Object.values(stations).filter((s) => s.status === 'dead').length;
  const unused = Object.values(stations).filter((s) => s.status === 'unused').length;
  const filtersActive = Object.values(filters).some(Boolean);
  const isFaded = (id) => filtersActive && !matchesFilters(stations[id], filters);
  const shownCount = filtersActive ? Object.values(stations).filter((s) => matchesFilters(s, filters)).length : count;
  const drill = (field, value) => { setFilters({ ...NO_FILTERS, [field]: value }); setViewOpen(true); setView('plan'); };
  const menu = (fn) => (e) => { e.currentTarget.closest('details').open = false; fn(); };
  const exportXlsx = async () => { try { await downloadXlsx(); } catch (e) { setError(e.message); } };
  const printPlan = () => { close(); setFocus(null); setView('plan'); setTimeout(() => window.print(), 400); };

  // a system unit sits at the workstation that has its MAC address (no MAC on the unit yet: same serial number)
  const deployIdx = deployIndex(stations);
  const unitByBox = {};
  units.forEach((u) => stationsOf(u, deployIdx).forEach((s) => { unitByBox[s.boxId] = u; }));
  const showOnPlan = (id) => { setView('plan'); setQuery(stations[id]?.workstationNo || id); pin(id); setFlyTo({ id }); };

  if (locked) {
    return showLogin
      ? <Login onBack={() => setShowLogin(false)} onDone={(u) => { setUser(u); setLocked(false); setShowLogin(false); setView('dash'); load(); }} />
      : <Landing onLogin={() => setShowLogin(true)} />;
  }

  return (
    <div className="app shell">
      <aside className="side">
        <div className="lp-logo"><i /><span className="t">Workstation inventory</span></div>
        <nav>
          {NAV.map(([v, label, icon]) => (
            <button key={v} className={`navbtn${view === v ? ' on' : ''}`} title={label} onClick={() => { close(); setView(v); }}><em>{icon}</em><span className="t">{label}</span></button>
          ))}
        </nav>
        <span className="grow" />
        <button className="navbtn" title="Account" onClick={() => setAccountOpen(true)}><em>●</em><span className="t">{user?.username} <small>({user?.role})</small></span></button>
      </aside>
      <div className="content">
      <header className="top">
        <h1>{TITLES[view]}</h1>
        <span className="muted">{count - dead - unused} stations{unused ? ` • ${unused} not used` : ''}{dead ? ` • ${dead} dead ports` : ''}</span>
        <span className="grow" />
        {view === 'plan' && (
          <>
            <input className="search" placeholder="Search no., project, IP, MAC, specs" value={query} onChange={(e) => setQuery(e.target.value)} />
            <button className={viewOpen || filtersActive || colorBy !== 'status' ? 'primary' : ''} onClick={() => setViewOpen((v) => !v)}>Color / filter</button>
            {canEdit && <button className={selectMode ? 'primary' : ''} onClick={toggleSelect}>{selectMode ? 'Done selecting' : 'Select multiple'}</button>}
            {canEdit && <button className={addMode ? 'primary' : ''} onClick={() => { close(); setSelectMode(false); setZoneMode(false); setPicked([]); setAddMode(!addMode); }}>{addMode ? 'Done adding boxes' : '+ Add box'}</button>}
            {zoneProjects.length > 0 && (
              <select value={focus || ''} onChange={(e) => { close(); setFocus(e.target.value || null); }} title="Zoom in on a project">
                <option value="">Full plan</option>
                {zoneProjects.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            )}
            {canEdit && <button className={zoneMode ? 'primary' : ''} onClick={toggleZones}>{zoneMode ? 'Done editing areas' : 'Project areas'}</button>}
          </>
        )}
        <details className="menu">
          <summary>Export</summary>
          <div>
            <button onClick={menu(() => downloadCSV(stations))} disabled={!count}>CSV</button>
            <button onClick={menu(exportXlsx)}>Excel (.xlsx)</button>
            <button onClick={menu(printPlan)}>Print floor plan / PDF</button>
          </div>
        </details>
      </header>
      {error && <p className="banner">{error}</p>}
      {view === 'plan' && viewOpen && (
        <ViewBar colorBy={colorBy} onColorBy={setColorBy} filters={filters} onFilters={setFilters} shown={shownCount} total={count}
          lists={{ projects, teamLeaders: options.team_leader, clients: options.client }} />
      )}
      <div className="printtitle">Workstation floor plan · {new Date().toLocaleDateString()}</div>
      {view === 'dash' ? <Dashboard stations={stations} units={units} user={user} onDrill={drill} onGo={(v) => { close(); setView(v); }} />
        : view === 'units' ? <Units units={units} setUnits={setUnits} stations={stations} options={options} onAddOption={addOption} canEdit={canEdit} onShowBox={showOnPlan} onStationsChanged={() => api.list().then(setStations).catch(() => {})} />
        : view === 'inv' ? <Inventory stations={stations} unitByBox={unitByBox} onOpen={showOnPlan} /> : (
        <main>
          {(colorBy !== 'status' || viewOpen) && legend.length > 0 && (
            <div className="legend">
              <b>{COLOR_FIELDS[colorBy]}</b>
              {legend.map((l) => <div key={l.label}><i style={{ background: l.color }} />{l.label}<span>{l.count}</span></div>)}
            </div>
          )}
          <FloorPlan stations={stations} selected={active} matches={matches} dups={dups}
            colors={colors} isFaded={isFaded} flyTo={flyTo} onFlown={() => setFlyTo(null)}
            onSelect={pin} onOpen={(id) => { pin(id); if (canEdit) setModal(id); }} onHover={hover} onLeave={leave} onBackground={close}
            boxes={boxes} hidden={hidden} addMode={addMode}
            selectMode={selectMode} picked={pickedSet}
            onToggle={(id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))}
            onPickMany={(ids) => setPicked((p) => [...new Set([...p, ...ids])])}
            zones={zones} zoneMode={zoneMode} selectedZone={selectedZone} focus={focus}
            onFocus={(p) => { close(); setFocus(p); }} onDrawZone={setPendingZone} onPickZone={setSelectedZone} onPlace={(x, y) => setPending({ x, y })} />
          {zoneMode && zone && (
            <div className="popup">
              <ZonePanel key={zone.id} zone={zone} projects={projects} count={inside(zone).filter((id) => stations[id]).length}
                onAddProject={addProject} onSaveProject={(p) => changeZoneProject(zone.id, p)}
                onApply={() => applyProjectInside(zone)} onDelete={() => deleteZone(zone.id)} onClose={() => setSelectedZone(null)} />
            </div>
          )}
          {selectMode && picked.length > 0 && (
            <div className="popup">
              <BulkPanel count={picked.length} options={options} onAddOption={addOption}
                onApply={bulkApply} onDelete={bulkDelete} onClear={() => setPicked([])} />
            </div>
          )}
          {active && (
            <div className="popup" onMouseEnter={keepOpen} onMouseLeave={leave}>
              <StationPanel boxId={active} station={stations[active]} isDup={dups.has(active)} canEdit={canEdit} unit={unitByBox[active]}
                onEdit={(id) => { pin(id); setModal(id); }} onChange={put} onClose={close} onRemoveBox={removeBox}
                onSave={(id, d) => save(id, d).catch((e) => setError(e.message))} />
            </div>
          )}
        </main>
      )}
    </div>
      {pendingZone && <ZoneModal projects={projects} onAddProject={addProject} onSave={saveZone} onClose={() => setPendingZone(null)} />}
      {pending && <BoxModal suggest={suggestId()} onSave={saveBox} onClose={() => setPending(null)} />}
      {modal && <StationModal key={modal} boxId={modal} station={stations[modal]} projects={projects} onAddProject={addProject} options={options} onAddOption={addOption} onSave={save} onRemove={remove} onClose={() => setModal(null)} />}
      {accountOpen && <AccountModal user={user} onClose={() => setAccountOpen(false)} onLogout={logout} />}
    </div>
  );
}
