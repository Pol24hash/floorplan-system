import { useEffect, useMemo, useState } from 'react';
import OptionSelect from './OptionSelect.jsx';
import { unitsApi } from '../api/units.js';
import { deployMap, norm } from '../utils/stations.js';

export default function UnitModal({ unit, units, stations, options, onAddOption, onSaved, onClose }) {
  const isNew = !unit;
  const [serials, setSerials] = useState('');
  const [serial, setSerial] = useState(unit?.serialNo ?? '');
  const [brand, setBrand] = useState(unit?.brand ?? '');
  const [specs, setSpecs] = useState(unit?.specs ?? '');
  const [err, setErr] = useState('');
  const map = useMemo(() => deployMap(stations), [stations]);
  const known = new Set(units.filter((u) => u.id !== unit?.id).map((u) => norm(u.serialNo)));

  // What the floor plan says about each serial number being typed
  const check = (isNew ? serials.split('\n') : [serial]).map((s) => s.trim()).filter(Boolean).map((s) => {
    const at = map.get(norm(s)) || [];
    return { s, at, dup: known.has(norm(s)) };
  });

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const res = isNew
        ? await unitsApi.add({ brand, specs, serials: serials.split('\n') })
        : await unitsApi.update(unit.id, { brand, specs, serialNo: serial });
      onSaved(res);
      onClose();
    } catch (x) { setErr(x.message); }
  };

  return (
    <div className="backdrop" onMouseDown={onClose}>
      <form className="modal wide" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>{isNew ? 'Add system units' : 'Edit system unit'}</h2>
        {isNew
          ? <label>Serial numbers (one per line)<textarea rows="4" value={serials} onChange={(e) => setSerials(e.target.value)} autoFocus placeholder={'SN-0001\nSN-0002'} /></label>
          : <label>Serial number<input value={serial} onChange={(e) => setSerial(e.target.value)} autoFocus /></label>}
        {check.length > 0 && (
          <ul className="checks">
            {check.map((c) => (
              <li key={c.s}>
                <b>{c.s}</b>
                {c.dup ? <span className="pill dead">Already in the inventory</span>
                  : c.at.length ? <span className="pill deployed">Deployed · {c.at[0].workstationNo} (box {c.at[0].boxId}){c.at.length > 1 ? ` +${c.at.length - 1} more` : ''}</span>
                  : <span className="pill unused">Not on the floor plan yet · in stock</span>}
              </li>
            ))}
          </ul>
        )}
        <div className="grid2">
          <div><OptionSelect label="Brand" value={brand} options={options.brand || []} onChange={setBrand} onAdd={(n) => onAddOption('brand', n)} /></div>
          <div><OptionSelect label="Specs (optional)" value={specs} options={options.spec || []} onChange={setSpecs} onAdd={(n) => onAddOption('spec', n)} /></div>
        </div>
        <p className="muted">Deployment is checked automatically: a unit counts as deployed when the same serial number is entered on a workstation in the floor plan.</p>
        {err && <p className="error">{err}</p>}
        <div className="row"><span className="grow" /><button type="button" onClick={onClose}>Cancel</button><button className="primary">{isNew ? 'Add' : 'Save'}</button></div>
      </form>
    </div>
  );
}
