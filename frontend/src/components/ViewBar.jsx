import { STATUS_LABEL } from '../utils/stations.js';

export const COLOR_FIELDS = { status: 'Status', project: 'Project', teamLeader: 'Team leader', client: 'Client' };

export default function ViewBar({ colorBy, onColorBy, filters, onFilters, lists, shown, total }) {
  const pick = (k, label, values, labelOf = (v) => v) => (
    <label>{label}
      <select value={filters[k]} onChange={(e) => onFilters({ ...filters, [k]: e.target.value })}>
        <option value="">All</option>
        {values.map((v) => <option key={v} value={v}>{labelOf(v)}</option>)}
      </select>
    </label>
  );
  const active = Object.values(filters).some(Boolean);
  return (
    <div className="viewbar">
      <label>Color by
        <select value={colorBy} onChange={(e) => onColorBy(e.target.value)}>
          {Object.entries(COLOR_FIELDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <b>Filter</b>
      {pick('project', 'Project', lists.projects)}
      {pick('teamLeader', 'Team leader', lists.teamLeaders)}
      {pick('client', 'Client', lists.clients)}
      {pick('status', 'Status', Object.keys(STATUS_LABEL), (v) => STATUS_LABEL[v])}
      {active && <><button onClick={() => onFilters({ project: '', teamLeader: '', client: '', status: '' })}>Clear filters</button><span className="muted">{shown} of {total} stations match</span></>}
    </div>
  );
}
