import { useState } from 'react';
import OptionSelect from './OptionSelect.jsx';

export default function ZonePanel({ zone, projects, count, onAddProject, onSaveProject, onApply, onDelete, onClose }) {
  const [project, setProject] = useState(zone.project);
  const [msg, setMsg] = useState('');
  const run = async (fn) => { try { setMsg(await fn()); } catch (e) { setMsg(e.message); } };

  return (
    <aside className="panel">
      <header><h2>Project area</h2><button className="link" onClick={onClose}>Close</button></header>
      <p className="muted">{count} stations inside this area.</p>
      <OptionSelect label="Project" value={project} options={projects} onChange={setProject} onAdd={onAddProject} />
      <button style={{ marginTop: 6 }} disabled={!project || project === zone.project} onClick={() => run(async () => { await onSaveProject(project); return 'Project changed.'; })}>Save project</button>
      <div className="muted" style={{ marginTop: 14 }}>Optional</div>
      <button style={{ marginTop: 4 }} onClick={() => run(onApply)}>Set this project on the stations inside</button>
      {msg && <p className="muted" style={{ marginTop: 12 }}>{msg}</p>}
      <button className="danger" style={{ marginTop: 16 }} onClick={onDelete}>Delete area</button>
    </aside>
  );
}
