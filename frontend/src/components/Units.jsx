import { useMemo, useState } from 'react';
import { unitsApi } from '../api/units.js';
import { deployMap, norm } from '../utils/stations.js';
import UnitModal from './UnitModal.jsx';

export default function Units({ units, setUnits, stations, options, onAddOption, canEdit, onShowBox }) {
  const [q, setQ] = useState('');
  const [show, setShow] = useState('all');   // all | deployed | stock
  const [brand, setBrand] = useState('');
  const [edit, setEdit] = useState(null);    // null | 'new' | a unit
  const [err, setErr] = useState('');

  // Deployment comes from the floor plan: the serial number typed on a workstation.
  const map = useMemo(() => deployMap(stations), [stations]);
  const at = (u) => map.get(norm(u.serialNo)) || [];
  const label = (s) => `${s.workstationNo} (box ${s.boxId})`;
  const deployed = units.filter((u) => at(u).length).length;
  const known = new Set(units.map((u) => norm(u.serialNo)));
  const unregistered = [...map.entries()].filter(([k]) => !known.has(k)).map(([serial, list]) => ({ serial, at: list }));

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return units
      .filter((u) => (show === 'all' || (show === 'deployed') === (at(u).length > 0)) && (!brand || u.brand === brand))
      .filter((u) => !needle || [u.serialNo, u.brand, u.specs, ...at(u).map(label)].some((v) => (v || '').toLowerCase().includes(needle)))
      .sort((a, b) => a.serialNo.localeCompare(b.serialNo, undefined, { numeric: true }));
  }, [units, map, q, show, brand]);

  const saved = (res) => setUnits((list) => (Array.isArray(res) ? [...list, ...res] : list.map((u) => (u.id === res.id ? res : u))));
  const del = async (u) => {
    if (!confirm(`Delete unit ${u.serialNo}?`)) return;
    try { await unitsApi.remove(u.id); setUnits((l) => l.filter((x) => x.id !== u.id)); } catch (e) { setErr(e.message); }
  };
  const addAll = async () => {
    try { saved(await unitsApi.add({ serials: unregistered.map((x) => x.serial) })); setErr(''); } catch (e) { setErr(e.message); }
  };

  return (
    <div className="dash space inv">
      <div className="ring" />
      <section className="dhero small">
        <span className="eyebrow">System units</span>
        <h1>Every PC, <span className="dim">tracked by serial number.</span></h1>
        <p className="muted">A unit is marked deployed automatically when its serial number is entered on a workstation in the floor plan.</p>
        <div className="unitstats">
          <span className="glass"><b>{units.length}</b> units</span>
          <span className="glass"><b>{deployed}</b> deployed</span>
          <span className="glass"><b>{units.length - deployed}</b> in stock</span>
        </div>
        <div className="row">
          <input className="invsearch" placeholder="Search serial, brand, specs or workstation" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="darksel" value={show} onChange={(e) => setShow(e.target.value)}>
            <option value="all">All units</option><option value="deployed">Deployed</option><option value="stock">In stock</option>
          </select>
          <select className="darksel" value={brand} onChange={(e) => setBrand(e.target.value)}>
            <option value="">All brands</option>
            {(options.brand || []).map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          {canEdit && <button className="btn-primary" onClick={() => setEdit('new')}>+ Add system units</button>}
        </div>
        {err && <p className="error">{err}</p>}
      </section>

      {unregistered.length > 0 && (
        <div className="glass notice">
          <div>
            <b>{unregistered.length} serial number{unregistered.length > 1 ? 's' : ''} on the floor plan {unregistered.length > 1 ? 'are' : 'is'} not in the inventory yet.</b>
            <div className="muted">{unregistered.slice(0, 5).map((x) => `${x.serial} → ${label(x.at[0])}`).join(' · ')}{unregistered.length > 5 ? ` · +${unregistered.length - 5} more` : ''}</div>
          </div>
          {canEdit && <button className="btn-ghost" onClick={addAll}>Add them to the inventory</button>}
        </div>
      )}

      <div className="invwrap glass">
        <table>
          <thead><tr><th>Serial no.</th><th>Brand</th><th>Specs</th><th>Deployment</th>{canEdit && <th />}</tr></thead>
          <tbody>
            {rows.map((u) => {
              const where = at(u);
              return (
                <tr key={u.id} onClick={() => where.length && onShowBox(where[0].boxId)} title={where.length ? 'Show on the floor plan' : ''}>
                  <td><b>{u.serialNo}</b></td>
                  <td>{u.brand}</td>
                  <td className="wrap">{u.specs}</td>
                  <td>
                    {where.length === 0 ? <span className="pill unused">In stock</span>
                      : <span className={`pill deployed${where.length > 1 ? ' dup' : ''}`}>Deployed · {label(where[0])}{where.length > 1 ? ` +${where.length - 1} more (same serial on several workstations)` : ''}</span>}
                  </td>
                  {canEdit && (
                    <td onClick={(e) => e.stopPropagation()}>
                      <button className="link" onClick={() => setEdit(u)}>Edit</button>
                      <button className="link" onClick={() => del(u)}>Delete</button>
                    </td>
                  )}
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={5} className="muted">{units.length ? 'No units match.' : 'No system units yet. Add the first one.'}</td></tr>}
          </tbody>
        </table>
      </div>
      {edit && <UnitModal unit={edit === 'new' ? null : edit} units={units} stations={stations} options={options} onAddOption={onAddOption} onSaved={saved} onClose={() => setEdit(null)} />}
    </div>
  );
}
