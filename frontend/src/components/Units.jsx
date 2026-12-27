import { useMemo, useState } from 'react';
import { unitsApi } from '../api/units.js';
import { deployIndex, stationsOf, normMac } from '../utils/stations.js';
import UnitModal from './UnitModal.jsx';

export default function Units({ units, setUnits, stations, options, onAddOption, canEdit, onShowBox, onStationsChanged }) {
  const [q, setQ] = useState('');
  const [show, setShow] = useState('all');   // all | deployed | stock
  const [brand, setBrand] = useState('');
  const [edit, setEdit] = useState(null);    // null | 'new' | a unit
  const [msg, setMsg] = useState('');

  // Deployment comes from the floor plan: the MAC address entered on a workstation.
  const idx = useMemo(() => deployIndex(stations), [stations]);
  const at = (u) => stationsOf(u, idx);
  const label = (s) => `${s.workstationNo} (box ${s.boxId})`;
  const deployed = units.filter((u) => at(u).length).length;
  const unitMacs = new Set(units.map((u) => normMac(u.mac)).filter(Boolean));
  const unlinked = [...idx.byMac.keys()].filter((m) => !unitMacs.has(m));

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return units
      .filter((u) => (show === 'all' || (show === 'deployed') === (at(u).length > 0)) && (!brand || u.brand === brand))
      .filter((u) => !needle || [u.serialNo, u.mac, u.brand, u.specs, ...at(u).map(label)].some((v) => (v || '').toLowerCase().includes(needle)))
      .sort((a, b) => (a.serialNo || '~').localeCompare(b.serialNo || '~', undefined, { numeric: true }));
  }, [units, idx, q, show, brand]);

  const saved = (res) => {
    setUnits((list) => (Array.isArray(res) ? [...list, ...res] : list.map((u) => (u.id === res.id ? res : u))));
    onStationsChanged(); // a serial number edited here is also written to the workstation
  };
  const del = async (u) => {
    if (!confirm(`Delete unit ${u.serialNo || u.mac}?`)) return;
    try { await unitsApi.remove(u.id); setUnits((l) => l.filter((x) => x.id !== u.id)); } catch (e) { setMsg(e.message); }
  };
  const sync = async () => {
    try {
      const r = await unitsApi.sync();
      setUnits(await unitsApi.list());
      setMsg(`Added ${r.added} unit${r.added === 1 ? '' : 's'} from the floor plan${r.linked ? ` and linked ${r.linked} stock unit${r.linked === 1 ? '' : 's'}` : ''}.`);
    } catch (e) { setMsg(e.message); }
  };

  return (
    <div className="dash space inv">
      <div className="ring" />
      <section className="dhero small">
        <span className="eyebrow">System units</span>
        <h1>Every PC, <span className="dim">linked by MAC address.</span></h1>
        <p className="muted">A workstation with a MAC address on the floor plan appears here automatically as a deployed unit. Stock units you add by hand switch to deployed when their MAC is entered on a workstation.</p>
        <div className="unitstats">
          <span className="glass"><b>{units.length}</b> units</span>
          <span className="glass"><b>{deployed}</b> deployed</span>
          <span className="glass"><b>{units.length - deployed}</b> in stock</span>
        </div>
        <div className="row">
          <input className="invsearch" placeholder="Search serial, MAC, brand, specs or workstation" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="darksel" value={show} onChange={(e) => setShow(e.target.value)}>
            <option value="all">All units</option><option value="deployed">Deployed</option><option value="stock">In stock</option>
          </select>
          <select className="darksel" value={brand} onChange={(e) => setBrand(e.target.value)}>
            <option value="">All brands</option>
            {(options.brand || []).map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          {canEdit && <button className="btn-primary" onClick={() => setEdit('new')}>+ Add system units</button>}
        </div>
        {msg && <p className="muted">{msg}</p>}
      </section>

      {unlinked.length > 0 && (
        <div className="glass notice">
          <div>
            <b>{unlinked.length} workstation{unlinked.length > 1 ? 's' : ''} with a MAC address {unlinked.length > 1 ? 'are' : 'is'} not in the inventory yet.</b>
            <div className="muted">New and edited workstations are added automatically. This adds the ones entered before.</div>
          </div>
          {canEdit && <button className="btn-ghost" onClick={sync}>Add them to the inventory</button>}
        </div>
      )}

      <div className="invwrap glass">
        <table>
          <thead><tr><th>Serial no.</th><th>MAC</th><th>Brand</th><th>Specs</th><th>Deployment</th>{canEdit && <th />}</tr></thead>
          <tbody>
            {rows.map((u, i) => {
              const where = at(u);
              return (
                <tr key={u.id} className="rowin" style={{ '--i': Math.min(i, 24) }} onClick={() => where.length && onShowBox(where[0].boxId)} title={where.length ? 'Show on the floor plan' : ''}>
                  <td>{u.serialNo ? <b>{u.serialNo}</b> : <span className="muted">no serial yet</span>}{u.auto && <span className="tag"> from floor plan</span>}</td>
                  <td>{u.mac}</td>
                  <td>{u.brand}</td>
                  <td className="wrap">{u.specs}</td>
                  <td>
                    {where.length === 0 ? <span className="pill unused">In stock</span>
                      : <span className={`pill deployed${where.length > 1 ? ' dup' : ''}`}>Deployed · {label(where[0])}{where.length > 1 ? ` +${where.length - 1} more (same MAC on several workstations)` : ''}</span>}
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
            {rows.length === 0 && <tr><td colSpan={6} className="muted">{units.length ? 'No units match.' : 'No system units yet. Add stock, or enter a MAC address on a workstation.'}</td></tr>}
          </tbody>
        </table>
      </div>
      {edit && <UnitModal unit={edit === 'new' ? null : edit} units={units} stations={stations} options={options} onAddOption={onAddOption} onSaved={saved} onClose={() => setEdit(null)} />}
    </div>
  );
}
