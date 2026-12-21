import { W, H, SEATS, ROOMS, LINES } from '../data/layout.js';
import { useZoomPan } from '../hooks/useZoomPan.js';

export default function FloorPlan({ stations, selected, matches, dups, onSelect, onOpen, onHover, onLeave, onBackground }) {
  const { ref, t, moved, panning, onMouseDown } = useZoomPan(W, H);

  return (
    <div className="plan" ref={ref} onMouseDown={onMouseDown} onClick={() => !moved.current && onBackground()}>
      <svg width={W} height={H} style={{ transform: `translate(${t.x}px,${t.y}px) scale(${t.k})`, transformOrigin: '0 0' }}>
        <rect x="0" y="5" width="1557" height="514" className="wall" />
        {LINES.map((l, i) => <line key={i} x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} className="wall" />)}
        {ROOMS.map(([label, x, y, w, h, o = {}], i) => (
          <g key={i} className="room">
            <rect x={x} y={y} width={w} height={h} />
            <text
              x={x + w / 2} y={o.pos === 't' ? y + 9 : o.pos === 'b' ? y + h - 4 : y + h / 2}
              transform={o.v ? `rotate(-90 ${x + w / 2} ${y + h / 2})` : undefined}
              {...(o.v ? { x: x + w / 2, y: y + h / 2 } : {})}
              dominantBaseline="middle" textAnchor="middle">{label}</text>
          </g>
        ))}
        {SEATS.map((s) => {
          const st = stations[s.id];
          const cls = ['seat', st && 'used', matches.has(s.id) && 'match', dups.has(s.id) && 'dup', selected === s.id && 'sel'].filter(Boolean).join(' ');
          return (
            <g key={s.id} className={cls}
               onClick={(e) => { e.stopPropagation(); if (!moved.current) onSelect(s.id); }}
               onMouseEnter={() => !panning.current && onHover(s.id)}
               onMouseLeave={onLeave}
               onDoubleClick={() => onOpen(s.id)}>
              <rect x={s.x} y={s.y} width={s.w} height={s.h} />
              <text x={s.x + s.w / 2} y={s.y + s.h / 2 + 0.5} dominantBaseline="middle" textAnchor="middle">
                {st ? st.workstationNo : s.id}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="hint">Scroll to zoom • hold left click and drag to move • hover a box for info • click to keep it open • double-click to edit</div>
    </div>
  );
}
