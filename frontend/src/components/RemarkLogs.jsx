import { useState } from 'react';
import { api } from '../api/stations.js';

const today = () => new Date().toISOString().slice(0, 10);

export default function RemarkLogs({ station, onChange }) {
  const [date, setDate] = useState(today());
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const logs = [...station.remarks].sort((a, b) => b.date.localeCompare(a.date));

  const add = async (e) => {
    e.preventDefault();
    try { onChange(await api.addRemark(station.boxId, { date, text })); setText(''); setErr(''); }
    catch (x) { setErr(x.message); }
  };

  return (
    <div className="logs">
      <form onSubmit={add}>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <textarea rows="2" value={text} onChange={(e) => setText(e.target.value)} placeholder="What was done or updated?" />
        {err && <p className="error">{err}</p>}
        <button className="primary">Add log</button>
      </form>
      {logs.length === 0 && <p className="muted">No logs yet. Add the first one above.</p>}
      <ul>
        {logs.map((m) => (
          <li key={m.id}>
            <b>{m.date}</b>
            <button className="link" onClick={async () => onChange(await api.deleteRemark(station.boxId, m.id))}>Delete</button>
            <p>{m.text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
