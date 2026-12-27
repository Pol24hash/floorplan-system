import { useEffect, useState } from 'react';
import { http } from '../api/http.js';
import { setSession } from '../api/auth.js';

export default function Login({ onDone, onBack }) {
  const [hasUsers, setHasUsers] = useState(null);
  const [f, setF] = useState({ username: '', password: '', confirm: '', code: '' });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => { http('/api/auth/status').then((s) => setHasUsers(s.hasUsers)).catch((e) => setErr(e.message)); }, []);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      if (!hasUsers && f.password !== f.confirm) throw new Error('The two passwords are different.');
      const res = await http(hasUsers ? '/api/auth/login' : '/api/auth/setup', { method: 'POST', body: { username: f.username, password: f.password, code: f.code } });
      setSession(res.token, res.user);
      onDone(res.user);
    } catch (x) { setErr(x.message); }
  };

  return (
    <div className="space loginwrap">
      <div className="ring" />
      <form className="logincard glass" onSubmit={submit}>
        <div className="lp-logo"><i />Workstation inventory</div>
        <h2>{hasUsers === false ? 'Create the first account' : 'Login on the IT'}</h2>
        {hasUsers === null && !err && <p className="muted">Loading…</p>}
        {hasUsers === false && <p className="muted">No accounts yet. This first account becomes the admin.</p>}
        {hasUsers !== null && (
          <>
            <label>Username<input value={f.username} onChange={set('username')} autoFocus autoComplete="username" /></label>
            <label>Password<input type="password" value={f.password} onChange={set('password')} autoComplete={hasUsers ? 'current-password' : 'new-password'} /></label>
            {!hasUsers && <label>Repeat password<input type="password" value={f.confirm} onChange={set('confirm')} autoComplete="new-password" /></label>}
            {!hasUsers && <label>Setup code (the ACCESS_CODE set on the server)<input type="password" value={f.code} onChange={set('code')} /></label>}
            <button className="btn-primary">{hasUsers ? 'Log in' : 'Create admin account'}</button>
          </>
        )}
        {err && <p className="error">{err}</p>}
        {onBack && <button type="button" className="link" onClick={onBack}>← Back to the home page</button>}
      </form>
    </div>
  );
}
