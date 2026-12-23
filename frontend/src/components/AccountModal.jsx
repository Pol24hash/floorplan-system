import { useEffect, useState } from 'react';
import { authApi, usersApi } from '../api/accounts.js';

export default function AccountModal({ user, onClose, onLogout }) {
  const isAdmin = user.role === 'admin';
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState('');
  const [users, setUsers] = useState([]);
  const [nu, setNu] = useState({ username: '', password: '', role: 'editor' });
  const [err, setErr] = useState('');
  const load = () => usersApi.list().then(setUsers).catch((e) => setErr(e.message));
  useEffect(() => { if (isAdmin) load(); }, []);
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const act = async (fn, ok) => { try { await fn(); setErr(ok || ''); load(); } catch (x) { setErr(x.message); } };
  const changePw = async (e) => {
    e.preventDefault();
    try { await authApi.password(cur, next); setMsg('Password changed.'); setCur(''); setNext(''); } catch (x) { setMsg(x.message); }
  };

  return (
    <div className="backdrop" onMouseDown={onClose}>
      <div className="modal wide" onMouseDown={(e) => e.stopPropagation()}>
        <h2>{user.username} <span>{user.role}</span></h2>
        <form onSubmit={changePw} className="grid2">
          <label>Current password<input type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" /></label>
          <label>New password (8+ characters)<input type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" /></label>
          <div className="row span2"><button className="primary">Change password</button><span className="muted">{msg}</span></div>
        </form>

        {isAdmin && (
          <>
            <h2 style={{ marginTop: 14 }}>Accounts</h2>
            <p className="muted">Admin: everything, including accounts. Editor: can change stations and boxes. Viewer: can only look.</p>
            <ul className="users">
              {users.map((u) => (
                <li key={u.id}>
                  <b>{u.username}</b>
                  <select value={u.role} onChange={(e) => act(() => usersApi.update(u.id, { role: e.target.value }))}>
                    <option value="admin">Admin</option><option value="editor">Editor</option><option value="viewer">Viewer</option>
                  </select>
                  <button className="link" onClick={() => { const p = prompt(`New password for ${u.username} (8+ characters)`); if (p) act(() => usersApi.update(u.id, { password: p }), `Password changed for ${u.username}.`); }}>Reset password</button>
                  {u.id !== user.id && <button className="link" onClick={() => confirm(`Delete account ${u.username}?`) && act(() => usersApi.remove(u.id))}>Delete</button>}
                </li>
              ))}
            </ul>
            <form className="grid2" onSubmit={(e) => { e.preventDefault(); act(async () => { await usersApi.add(nu); setNu({ username: '', password: '', role: 'editor' }); }); }}>
              <label>New username<input value={nu.username} onChange={(e) => setNu({ ...nu, username: e.target.value })} autoComplete="off" /></label>
              <label>Password (8+ characters)<input type="password" value={nu.password} onChange={(e) => setNu({ ...nu, password: e.target.value })} autoComplete="new-password" /></label>
              <label>Role
                <select value={nu.role} onChange={(e) => setNu({ ...nu, role: e.target.value })}><option value="admin">Admin</option><option value="editor">Editor</option><option value="viewer">Viewer</option></select>
              </label>
              <div className="row" style={{ alignItems: 'flex-end' }}><button className="primary">Add account</button></div>
            </form>
          </>
        )}
        {err && <p className="error">{err}</p>}
        <div className="row"><button className="danger" onClick={onLogout}>Log out</button><span className="grow" /><button onClick={onClose}>Close</button></div>
      </div>
    </div>
  );
}
