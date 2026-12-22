import { useState } from 'react';

// Dropdown whose list can grow: pick "+ Add new…" to create an option.
export default function OptionSelect({ label, value, options, onChange, onAdd }) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [err, setErr] = useState('');

  const add = async () => {
    try {
      const list = await onAdd(name);
      onChange(list.find((o) => o.toLowerCase() === name.trim().toLowerCase()) ?? '');
      setAdding(false); setName(''); setErr('');
    } catch (x) { setErr(x.message); }
  };

  return (
    <>
      <label>{label}
        <select value={adding ? '__new__' : value} onChange={(e) => (e.target.value === '__new__' ? setAdding(true) : onChange(e.target.value))}>
          <option value="">None</option>
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
          <option value="__new__">+ Add new…</option>
        </select>
      </label>
      {adding && (
        <div className="row">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={`New ${label.toLowerCase()}`} autoFocus
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
          <button type="button" className="primary" onClick={add}>Add</button>
          <button type="button" onClick={() => { setAdding(false); setName(''); setErr(''); }}>Cancel</button>
        </div>
      )}
      {err && <p className="error">{err}</p>}
    </>
  );
}
