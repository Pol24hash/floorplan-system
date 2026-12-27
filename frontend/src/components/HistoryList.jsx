import { useEffect, useState } from 'react';
import { historyApi } from '../api/accounts.js';

export default function HistoryList({ box, limit = 30 }) {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { historyApi.list({ box, limit }).then(setRows).catch((e) => setErr(e.message)); }, [box]);

  if (err) return <p className="error">{err}</p>;
  if (!rows) return <p className="muted">Loading…</p>;
  if (!rows.length) return <p className="muted">No changes recorded yet.</p>;
  return (
    <ul className="hist">
      {rows.map((h) => (
        <li key={h.id}>
          <b>{h.action}</b>{!box && h.box_id && <> · box {h.box_id}</>}
          {h.details && <div>{h.details}</div>}
          <small>{h.username !== undefined ? `${h.username || 'system'} · ` : ''}{new Date(h.at).toLocaleString()}</small>
        </li>
      ))}
    </ul>
  );
}
