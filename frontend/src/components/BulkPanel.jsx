import { useState } from 'react';
import OptionSelect from './OptionSelect.jsx';

export default function BulkPanel({ count, options, onAddOption, onApply, onDelete, onClear }) {
  const [tl, setTl] = useState('');
  const [client, setClient] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const run = async (changes) => {
    setBusy(true);
    try { setMsg(await onApply(changes)); } catch (e) { setMsg(e.message); } finally { setBusy(false); }
  };

  return (
    <aside className="panel">
      <header><h2>{count} selected</h2><button className="link" onClick={onClear}>Clear</button></header>
      <p className="muted">Changes apply to every selected box. Choose "None" and apply to clear a value.</p>

      <OptionSelect label="Team leader" value={tl} options={options.team_leader || []} onChange={setTl} onAdd={(n) => onAddOption('team_leader', n)} />
      <button style={{ marginTop: 6 }} disabled={busy} onClick={() => run({ teamLeader: tl })}>Apply team leader</button>

      <OptionSelect label="Client" value={client} options={options.client || []} onChange={setClient} onAdd={(n) => onAddOption('client', n)} />
      <button style={{ marginTop: 6 }} disabled={busy} onClick={() => run({ client })}>Apply client</button>

      <div className="muted" style={{ marginTop: 14 }}>Status</div>
      <div className="row" style={{ marginTop: 4 }}>
        {[['active', 'In use'], ['unused', 'Not used'], ['dead', 'Dead port']].map(([v, label]) => (
          <button key={v} disabled={busy} onClick={() => run({ status: v })}>{label}</button>
        ))}
      </div>

      {msg && <p className="muted" style={{ marginTop: 12 }}>{msg}</p>}
      <button className="danger" style={{ marginTop: 16 }} disabled={busy} onClick={onDelete}>Delete selected boxes</button>
    </aside>
  );
}
