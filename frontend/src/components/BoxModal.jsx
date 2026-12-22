import { useEffect, useState } from 'react';

export default function BoxModal({ suggest, onSave, onClose }) {
  const [id, setId] = useState(suggest);
  const [err, setErr] = useState('');

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    try { await onSave(id.trim()); } catch (x) { setErr(x.message); }
  };

  return (
    <div className="backdrop" onMouseDown={onClose}>
      <form className="modal" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>New box</h2>
        <label>Box number<input value={id} onChange={(e) => setId(e.target.value)} maxLength={12} autoFocus /></label>
        <p className="muted">This is the box's name on the floor plan. Add the station info after placing it.</p>
        {err && <p className="error">{err}</p>}
        <div className="row"><span className="grow" /><button type="button" onClick={onClose}>Cancel</button><button className="primary">Place box</button></div>
      </form>
    </div>
  );
}
