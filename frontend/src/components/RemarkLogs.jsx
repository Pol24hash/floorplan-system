import { useState } from 'react';
import { api } from '../api/stations.js';
import { CATEGORY_LABEL } from '../utils/stations.js';

const today = () => new Date().toISOString().slice(0, 10);

export default function RemarkLogs({ station, onChange, canEdit }) {
  const [date, setDate] = useState(today());
  const [category, setCategory] = useState('general');
  const [status, setStatus] = useState('closed');
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const logs = [...station.remarks].sort((a, b) => b.date.localeCompare(a.date));
  const run = async (fn) => { try { onChange(await fn()); setErr(''); } catch (x) { setErr(x.message); } };

  const add = async (e) => {
    e.preventDefault();
    await run(() => api.addRemark(station.boxId, { date, text, category, status }));
    setText('');
  };

  return (
    <div className="logs">
      {canEdit && (
        <form onSubmit={add}>
          <div className="row" style={{ marginTop: 0 }}>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {Object.entries(CATEGORY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="closed">Note (nothing to follow up)</option>
            <option value="open">Open follow-up</option>
          </select>
          <textarea rows="2" value={text} onChange={(e) => setText(e.target.value)} placeholder="What was done or updated?" />
          <button className="primary">Add log</button>
        </form>
      )}
      {err && <p className="error">{err}</p>}
      {logs.length === 0 && <p className="muted">No logs yet.</p>}
      <ul>
        {logs.map((m) => (
          <li key={m.id}>
            <b>{m.date}</b> <span className="tag">{CATEGORY_LABEL[m.category] || m.category}</span>{' '}
            {m.status === 'open' && <span className="tag open">Open</span>}
            {m.author && <small className="muted"> by {m.author}</small>}
            {canEdit && (
              <span style={{ float: 'right' }}>
                <button className="link" onClick={() => run(() => api.setRemarkStatus(station.boxId, m.id, m.status === 'open' ? 'closed' : 'open'))}>{m.status === 'open' ? 'Mark done' : 'Reopen'}</button>
                <button className="link" onClick={() => run(() => api.deleteRemark(station.boxId, m.id))}>Delete</button>
              </span>
            )}
            <p>{m.text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
