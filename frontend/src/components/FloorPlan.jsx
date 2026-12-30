import { useEffect, useRef, useState } from 'react';
import { W, H, CW, CH, SEATS, ROOMS, LINES } from '../data/layout.js';
import { useZoomPan } from '../hooks/useZoomPan.js';

const COLORS = ['#1f6f5c', '#c2410c', '#1d4ed8', '#9333ea', '#be185d', '#a16207', '#0e7490', '#4d7c0f'];
const zoneColor = (p) => COLORS[[...p].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length];

export default function FloorPlan({
  stations, selected, matches, dups, onSelect, onOpen, onHover, onLeave, onBackground,
  boxes = [], hidden = [], addMode, onPlace, selectMode, picked = new Set(), onToggle, onPickMany,
  zones = [], zoneMode, selectedZone, focus, onFocus, onDrawZone, onPickZone, colors = {}, isFaded = () => false, flyTo, onFlown = () => {},
}) {
  const { ref, t, moved, panning, onPointerDown, animateTo, viewFor, fitTarget, zoomBy } = useZoomPan(W, H);
  const [touchDraw, setTouchDraw] = useState(false); // touch screens: false = a finger moves the plan, true = it draws a rectangle
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const [ghost, setGhost] = useState(null);
  const [mq, setMq] = useState(null);       // rectangle while dragging (select boxes / draw a project area)
  const mqRef = useRef({ moved: false });
  const [shown, setShown] = useState(null); // project whose scope is on screen (kept until the zoom-out ends)
  const [dim, setDim] = useState(0);        // 0 = normal, 1 = background fully blurred
  const first = useRef(true);

  const all = [...SEATS.filter((s) => !hidden.includes(s.id)), ...boxes.map((b) => ({ id: b.id, x: b.x, y: b.y, w: CW, h: CH, custom: true }))];
  const overlaps = (x, y) => all.some((s) => x < s.x + s.w - 1 && x + CW > s.x + 1 && y < s.y + s.h - 1 && y + CH > s.y + 1);

  // Project areas: the smallest area under a point wins.
  const zoneAt = (x, y) => zones.filter((z) => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h).sort((a, b) => a.w * a.h - b.w * b.h)[0];
  const rects = shown ? zones.filter((z) => z.project === shown) : [];
  const inScope = (s) => rects.some((z) => {
    const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
    return cx >= z.x && cx <= z.x + z.w && cy >= z.y && cy <= z.y + z.h;
  });

  // Zoom in on a project (blur the rest) or glide back to the full plan.
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const d0 = dim;
    if (focus) {
      const rs = zones.filter((z) => z.project === focus);
      if (!rs.length) return;
      const x1 = Math.min(...rs.map((z) => z.x)), y1 = Math.min(...rs.map((z) => z.y));
      const x2 = Math.max(...rs.map((z) => z.x + z.w)), y2 = Math.max(...rs.map((z) => z.y + z.h));
      setShown(focus);
      animateTo(viewFor({ x: x1, y: y1, w: x2 - x1, h: y2 - y1 }), 800, (e) => setDim(d0 + (1 - d0) * e));
    } else {
      animateTo(fitTarget(), 700, (e) => { setDim(d0 * (1 - e)); if (e === 1) setShown(null); });
    }
  }, [focus]);

  // "Show on the floor plan" from the lists: glide to that box.
  useEffect(() => {
    if (!flyTo) return undefined;
    const id = setTimeout(() => {
      const s = all.find((b) => b.id === flyTo.id);
      if (s) animateTo(viewFor({ x: s.x - 50, y: s.y - 30, w: s.w + 100, h: s.h + 60 }, 4), 700);
      onFlown();
    }, 150);
    return () => clearTimeout(id);
  }, [flyTo]);

  const toPlan = (e) => {
    const r = ref.current.getBoundingClientRect();
    return { x: (e.clientX - r.left - t.x) / t.k, y: (e.clientY - r.top - t.y) / t.k };
  };

  // Select mode / project-area mode: drag a rectangle (mouse, pen, or a finger when "Drag: draw" is on).
  const startMarquee = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const id = e.pointerId;
    const a = toPlan(e);
    mqRef.current.moved = false;
    const move = (m) => {
      if (m.pointerId !== id) return;
      const b = toPlan(m);
      if (Math.abs(b.x - a.x) + Math.abs(b.y - a.y) > 3) mqRef.current.moved = true;
      setMq({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
    };
    const up = (m) => {
      if (m.pointerId !== id) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      setMq(null);
      if (m.type === 'pointercancel') return;
      if (!mqRef.current.moved) { if (zoneMode) onPickZone(zoneAt(a.x, a.y)?.id ?? null); return; }
      const b = toPlan(m);
      const [x1, x2] = [Math.min(a.x, b.x), Math.max(a.x, b.x)], [y1, y2] = [Math.min(a.y, b.y), Math.max(a.y, b.y)];
      if (zoneMode) {
        const r = { x: Math.round(x1), y: Math.round(y1), w: Math.round(x2 - x1), h: Math.round(y2 - y1) };
        if (r.w >= 10 && r.h >= 10) onDrawZone(r);
        return;
      }
      onPickMany(all.filter((s) => s.x < x2 && s.x + s.w > x1 && s.y < y2 && s.y + s.h > y1).map((s) => s.id));
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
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

  // Double-click inside a project area (not on a box) zooms to that project; double-click outside it goes back.
  const dbl = (e) => {
    if (addMode || selectMode || zoneMode) return;
    const p = toPlan(e), z = zoneAt(p.x, p.y);
    if (focus) { if (!z || z.project !== focus) onFocus(null); } else if (z) onFocus(z.project);
  };

  const renderSeat = (s) => {
    const st = stations[s.id];
    const cls = ['seat', s.custom && 'custom', picked.has(s.id) && 'picked', st && 'used', st?.status && st.status !== 'active' && st.status, matches.has(s.id) && 'match', dups.has(s.id) && 'dup', selected === s.id && 'sel', shown && !inScope(s) && 'dim', isFaded(s.id) && 'faded'].filter(Boolean).join(' ');
    return (
      <g key={s.id} className={cls}
         onClick={(e) => { e.stopPropagation(); if (selectMode) { if (!mqRef.current.moved) onToggle(s.id); } else if (!moved.current) onSelect(s.id); }}
         onMouseEnter={() => !selectMode && !panning.current && onHover(s.id)}
         onMouseLeave={onLeave}
         onDoubleClick={(e) => { if (e.shiftKey) return; e.stopPropagation(); onOpen(s.id); }}>
        <rect x={s.x} y={s.y} width={s.w} height={s.h} style={colors[s.id] && !matches.has(s.id) ? { fill: colors[s.id] } : undefined} />
        <text x={s.x + s.w / 2} y={s.y + s.h / 2 + 0.5} dominantBaseline="middle" textAnchor="middle" style={colors[s.id] ? { fill: '#222' } : undefined}>
          {st ? st.workstationNo : s.id}
        </text>
        {st?.remarks?.some((m) => m.status === 'open') && <circle cx={s.x + s.w - 3} cy={s.y + 3} r="2.2" className="opendot" />}
      </g>
    );
  };

  const stop = (e) => e.stopPropagation();
  const onDown = (e) => {
    if (addMode) aim(e);
    if ((selectMode || zoneMode) && (e.pointerType !== 'touch' || touchDraw)) return startMarquee(e);
    return onPointerDown(e);
  };
  const tap = coarse ? 'Tap' : 'Click';
  const hintText = addMode ? `${tap} an empty spot to place a new box (it snaps next to nearby boxes)${coarse ? '' : ' • Esc to stop'}`
    : selectMode ? (coarse ? 'Tap boxes to select them • switch "Drag: draw" on to select with a rectangle' : 'Click boxes or drag a rectangle to select several • Esc to stop')
    : zoneMode ? (coarse ? 'Switch "Drag: draw" on, then drag to draw a project area • tap an area to edit it' : 'Drag on the plan to draw a project area • click an area to edit it • Esc to stop')
    : focus ? (coarse ? 'Project view • double-tap the blurred area or use the button to go back' : 'Project view • double-click the blurred area, press Esc or use the button to go back')
    : coarse ? 'Drag to move • pinch to zoom • tap a box for info'
    : 'Scroll to zoom • hold left click and drag to move • hover a box for info • double-click a box to edit • double-click inside a project area to focus it';

  return (
    <div className={`plan${addMode ? ' addmode' : ''}${selectMode ? ' selectmode' : ''}${zoneMode ? ' zonemode' : ''}`} ref={ref}
         onPointerDown={onDown} onPointerMove={aim} onMouseLeave={() => setGhost(null)} onDoubleClick={dbl}
         onClick={(e) => {
           if (moved.current) return;
           if (zoneMode) { if (!mqRef.current.moved) { const p = toPlan(e); onPickZone(zoneAt(p.x, p.y)?.id ?? null); } return; }
           if (addMode) { if (ghost && !ghost.bad) onPlace(ghost.x, ghost.y); } else onBackground();
         }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ transform: `translate(${t.x}px,${t.y}px) scale(${t.k})`, transformOrigin: '0 0' }}>
        <defs>
          <filter id="dimblur" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={2.5 * dim} /></filter>
        </defs>
        <g filter={dim > 0.02 ? 'url(#dimblur)' : undefined} opacity={1 - 0.6 * dim}>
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
          {all.filter((s) => !shown || !inScope(s)).map(renderSeat)}
        </g>
        {shown && <g>{all.filter(inScope).map(renderSeat)}</g>}
        {zoneMode && zones.map((z) => (
          <g key={z.id} className={`zone${selectedZone === z.id ? ' sel' : ''}`} style={{ '--zc': zoneColor(z.project) }}>
            <rect x={z.x} y={z.y} width={z.w} height={z.h} />
            <text x={z.x + 4} y={z.y + 11}>{z.project}</text>
          </g>
        ))}
        {mq && <rect className="marquee" x={Math.min(mq.x1, mq.x2)} y={Math.min(mq.y1, mq.y2)} width={Math.abs(mq.x2 - mq.x1)} height={Math.abs(mq.y2 - mq.y1)} />}
        {addMode && ghost && <rect x={ghost.x} y={ghost.y} width={CW} height={CH} className={`ghost${ghost.bad ? ' bad' : ''}`} />}
      </svg>
      {focus && shown && (
        <div className="focusbar" onPointerDown={stop} onMouseDown={stop} onClick={stop} onDoubleClick={stop}>
          <b>{focus}</b>
          <span>{all.filter(inScope).filter((s) => stations[s.id]).length} stations</span>
          <button onClick={() => onFocus(null)}>Back to full plan</button>
        </div>
      )}
      <div className="zoomctl" onPointerDown={stop} onMouseDown={stop} onClick={stop} onDoubleClick={stop}>
        <button onClick={() => zoomBy(1.4)} aria-label="Zoom in">+</button>
        <button onClick={() => zoomBy(1 / 1.4)} aria-label="Zoom out">−</button>
        <button onClick={() => animateTo(fitTarget(), 500)} aria-label="Show the whole plan">⤢</button>
      </div>
      {(selectMode || zoneMode) && (
        <button className="touchtool" onPointerDown={stop} onMouseDown={stop} onClick={(e) => { e.stopPropagation(); setTouchDraw((v) => !v); }}>{touchDraw ? 'Drag: draw' : 'Drag: move'}</button>
      )}
      <div className="hint">{hintText}</div>
    </div>
  );
}
