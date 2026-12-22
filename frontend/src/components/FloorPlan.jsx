import { useRef, useState } from 'react';
import { W, H, CW, CH, SEATS, ROOMS, LINES } from '../data/layout.js';
import { useZoomPan } from '../hooks/useZoomPan.js';

export default function FloorPlan({ stations, selected, matches, dups, onSelect, onOpen, onHover, onLeave, onBackground, boxes = [], hidden = [], addMode, onPlace, selectMode, picked = new Set(), onToggle, onPickMany }) {
  const { ref, t, moved, panning, onMouseDown } = useZoomPan(W, H);
  const [ghost, setGhost] = useState(null);
  const [mq, setMq] = useState(null);       // selection rectangle while dragging
  const mqRef = useRef({ moved: false });
  const all = [...SEATS.filter((s) => !hidden.includes(s.id)), ...boxes.map((b) => ({ id: b.id, x: b.x, y: b.y, w: CW, h: CH, custom: true }))];
  const overlaps = (x, y) => all.some((s) => x < s.x + s.w - 1 && x + CW > s.x + 1 && y < s.y + s.h - 1 && y + CH > s.y + 1);

  const toPlan = (e) => {
    const r = ref.current.getBoundingClientRect();
    return { x: (e.clientX - r.left - t.x) / t.k, y: (e.clientY - r.top - t.y) / t.k };
  };
  // Select mode: drag a rectangle to select every box it touches.
  const startMarquee = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const a = toPlan(e);
    mqRef.current.moved = false;
    const move = (m) => {
      const b = toPlan(m);
      if (Math.abs(b.x - a.x) + Math.abs(b.y - a.y) > 3) mqRef.current.moved = true;
      setMq({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
    };
    const up = (m) => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
      setMq(null);
      if (!mqRef.current.moved) return;
      const b = toPlan(m);
      const [x1, x2] = [Math.min(a.x, b.x), Math.max(a.x, b.x)], [y1, y2] = [Math.min(a.y, b.y), Math.max(a.y, b.y)];
      onPickMany(all.filter((s) => s.x < x2 && s.x + s.w > x1 && s.y < y2 && s.y + s.h > y1).map((s) => s.id));
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  };

  // Add mode: the preview box follows the cursor and snaps next to nearby boxes.
  const aim = (e) => {
    if (!addMode) return;
    const r = ref.current.getBoundingClientRect();
    const rx = (e.clientX - r.left - t.x) / t.k - CW / 2, ry = (e.clientY - r.top - t.y) / t.k - CH / 2;
    let x = rx, y = ry, best = 10;
    for (const s of all) {
      for (const [cx, cy] of [[s.x + s.w, s.y], [s.x - CW, s.y], [s.x, s.y + s.h], [s.x, s.y - CH]]) {
        const d = Math.hypot(cx - rx, cy - ry);
        if (d < best && !overlaps(cx, cy)) { best = d; x = cx; y = cy; }
      }
    }
    x = Math.round(Math.min(W - CW, Math.max(0, x)));
    y = Math.round(Math.min(H - CH, Math.max(0, y)));
    setGhost({ x, y, bad: overlaps(x, y) });
  };

  return (
    <div className={`plan${addMode ? ' addmode' : ''}${selectMode ? ' selectmode' : ''}`} ref={ref} onMouseDown={selectMode ? startMarquee : onMouseDown} onMouseMove={aim} onMouseLeave={() => setGhost(null)}
         onClick={() => { if (moved.current) return; if (addMode) { if (ghost && !ghost.bad) onPlace(ghost.x, ghost.y); } else onBackground(); }}>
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
        {all.map((s) => {
          const st = stations[s.id];
          const cls = ['seat', s.custom && 'custom', picked.has(s.id) && 'picked', st && 'used', st?.status && st.status !== 'active' && st.status, matches.has(s.id) && 'match', dups.has(s.id) && 'dup', selected === s.id && 'sel'].filter(Boolean).join(' ');
          return (
            <g key={s.id} className={cls}
               onClick={(e) => { e.stopPropagation(); if (selectMode) { if (!mqRef.current.moved) onToggle(s.id); } else if (!moved.current) onSelect(s.id); }}
               onMouseEnter={() => !selectMode && !panning.current && onHover(s.id)}
               onMouseLeave={onLeave}
               onDoubleClick={() => onOpen(s.id)}>
              <rect x={s.x} y={s.y} width={s.w} height={s.h} />
              <text x={s.x + s.w / 2} y={s.y + s.h / 2 + 0.5} dominantBaseline="middle" textAnchor="middle">
                {st ? st.workstationNo : s.id}
              </text>
            </g>
          );
        })}
        {mq && <rect className="marquee" x={Math.min(mq.x1, mq.x2)} y={Math.min(mq.y1, mq.y2)} width={Math.abs(mq.x2 - mq.x1)} height={Math.abs(mq.y2 - mq.y1)} />}
        {addMode && ghost && <rect x={ghost.x} y={ghost.y} width={CW} height={CH} className={`ghost${ghost.bad ? ' bad' : ''}`} />}
      </svg>
      <div className="hint">{addMode
        ? 'Click an empty spot to place a new box (it snaps next to nearby boxes) • Esc to stop'
        : selectMode ? 'Click boxes or drag a rectangle to select several • Esc to stop'
        : 'Scroll to zoom • hold left click and drag to move • hover a box for info • click to keep it open • double-click to edit'}</div>
    </div>
  );
}
