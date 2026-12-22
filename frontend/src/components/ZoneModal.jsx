import { useEffect, useState } from 'react';
import OptionSelect from './OptionSelect.jsx';

export default function ZoneModal({ projects, onAddProject, onSave, onClose }) {
  const [project, setProject] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    if (!project) return setErr('Choose a project first.');
    try { await onSave(project); } catch (x) { setErr(x.message); }
  };

  return (
    <div className="backdrop" onMouseDown={onClose}>
      <form className="modal" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>New project area</h2>
        <OptionSelect label="Project" value={project} options={projects} onChange={setProject} onAdd={onAddProject} />
        <p className="muted">The stations inside this area become the scope of the project. The area itself stays invisible.</p>
        {err && <p className="error">{err}</p>}
        <div className="row"><span className="grow" /><button type="button" onClick={onClose}>Cancel</button><button className="primary">Save area</button></div>
      </form>
    </div>
  );
}
