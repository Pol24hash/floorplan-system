import { useEffect, useMemo, useState } from 'react';
import OptionSelect from './OptionSelect.jsx';
import { unitsApi } from '../api/units.js';
import { deployIndex, stationsOf, parseUnitLine, normMac, norm } from '../utils/stations.js';

export default function UnitModal({ unit, units, stations, options, onAddOption, onSaved, onClose }) {
  const isNew = !unit;
  const idx = useMemo(() => deployIndex(stations), [stations]);
  const [lines, setLines] = useState('');
  const [serial, setSerial] = useState(unit?.serialNo ?? '');
  const [mac, setMac] = useState(unit?.mac ?? '');
  const [brand, setBrand] = useState(unit?.brand ?? '');
  const [specs, setSpecs] = useState(unit?.specs ?? '');
  const [err, setErr] = useState('');
  const deployedNow = !isNew && stationsOf(unit, idx).length > 0;   // its MAC is on the floor plan
  const others = units.filter((u) => u.id !== unit?.id);
  const knownSerials = new Set(others.map((u) => norm(u.serialNo)).filter(Boolean));
  const knownMacs = new Set(others.map((u) => normMac(u.mac)).filter(Boolean));

  // What the floor plan says about each entry being typed
  const check = (isNew ? lines.split('\n') : [`${serial} ${mac}`]).map(parseUnitLine).filter((p) => p.serial || p.mac).map((p) => ({
    ...p, at: stationsOf({ mac: p.mac, serialNo: p.serial }, idx), dup: !!((p.serial && knownSerials.has(p.serial)) || (p.mac && knownMacs.has(p.mac))),
  }));

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const res = isNew
        ? await unitsApi.add({ brand, specs, serials: lines.split('\n') })
        : await unitsApi.update(unit.id, { brand, specs, serialNo: serial, ...(deployedNow ? {} : { mac }) });
      onSaved(res);
      onClose();
    } catch (x) { setErr(x.message); }
  };

  return (
    <div className="backdrop" onMouseDown={onClose}>
      <form className="modal wide" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>{isNew ? 'Add system units (stock)' : 'Edit system unit'}</h2>
        {isNew
          ? <label>Serial numbers, one per line (add the MAC after a comma if you know it)<textarea rows="4" value={lines} onChange={(e) => setLines(e.target.value)} autoFocus placeholder={'SN-0001\nSN-0002, AA:BB:CC:DD:EE:02'} /></label>
          : (
            <div className="grid2">
              <label>Serial number<input value={serial} onChange={(e) => setSerial(e.target.value)} autoFocus /></label>
              <label>MAC address<input value={mac} onChange={(e) => setMac(e.target.value)} disabled={deployedNow} placeholder="AA:BB:CC:DD:EE:FF" /></label>
              {deployedNow && <p className="muted span2">This unit is deployed, so its MAC comes from the floor plan. Editing the serial number here also updates the workstation.</p>}
            </div>
          )}
        {check.length > 0 && (
          <ul className="checks">
            {check.map((c, i) => (
              <li key={i}>
                <b>{c.serial || '—'}</b>{c.mac && <span className="muted">{c.mac}</span>}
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
        <p className="muted">Deployment follows the MAC address: when a workstation on the floor plan has the unit&apos;s MAC, the unit is deployed. A unit with no MAC yet is matched by its serial number.</p>
        {err && <p className="error">{err}</p>}
        <div className="row"><span className="grow" /><button type="button" onClick={onClose}>Cancel</button><button className="primary">{isNew ? 'Add' : 'Save'}</button></div>
      </form>
    </div>
  );
}
