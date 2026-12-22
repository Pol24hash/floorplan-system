import { useState } from 'react';

export default function Login({ onSubmit }) {
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    const msg = await onSubmit(code.trim());
    if (msg) setErr(msg);
  };
  return (
    <div className="backdrop" style={{ background: 'var(--bg)' }}>
      <form className="modal" onSubmit={submit}>
        <h2>Workstation inventory</h2>
        <label>Access code<input type="password" value={code} onChange={(e) => setCode(e.target.value)} autoFocus /></label>
        {err && <p className="error">{err}</p>}
        <button className="primary">Open</button>
      </form>
    </div>
  );
}
