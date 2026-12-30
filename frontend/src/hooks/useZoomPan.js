import { useEffect, useRef, useState } from 'react';

// Mouse wheel / trackpad pinch / buttons zoom (never smaller than "whole plan visible and centered").
// One finger or the mouse drags the plan; two fingers pinch-zoom. animateTo() glides the view to a target.
export function useZoomPan(contentW, contentH) {
  const ref = useRef(null);
  const minK = useRef(0.3);
  const raf = useRef(0);
  const [t, setT] = useState({ k: 1, x: 0, y: 0 });
  const tRef = useRef(t);
  tRef.current = t;
  const moved = useRef(false);     // true after a drag or pinch, so the click that follows is ignored
  const panning = useRef(false);
  const gesture = useRef(null);
  const stop = () => cancelAnimationFrame(raf.current);

  // Keep the plan inside the view; if it is smaller than the view on an axis, center it.
  const fit = (el, { k, x, y }) => {
    const cw = el.clientWidth, ch = el.clientHeight;
    const w = contentW * k, h = contentH * k;
    return {
      k,
      x: w <= cw ? (cw - w) / 2 : Math.min(0, Math.max(cw - w, x)),
      y: h <= ch ? (ch - h) / 2 : Math.min(0, Math.max(ch - h, y)),
    };
  };
  const clampK = (k) => Math.min(8, Math.max(minK.current, k));

  useEffect(() => {
    const el = ref.current;
    let first = true;
    const measure = () => {
      minK.current = Math.min((el.clientWidth - 20) / contentW, (el.clientHeight - 20) / contentH);
      const force = first;
      first = false;
      setT((p) => fit(el, { ...p, k: force ? minK.current : Math.max(p.k, minK.current) }));
    };
    const onWheel = (e) => {
      e.preventDefault();
      stop();
      const r = el.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      const step = Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0012)); // ctrl + wheel = trackpad pinch
      setT(({ k, x, y }) => {
        const nk = clampK(k * step);
        const f = nk / k;
        return fit(el, { k: nk, x: px - (px - x) * f, y: py - (py - y) * f });
      });
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(el);
    window.addEventListener('orientationchange', measure);
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => { if (ro) ro.disconnect(); window.removeEventListener('orientationchange', measure); el.removeEventListener('wheel', onWheel); stop(); };
  }, [contentW, contentH]);

  // Mouse, pen and touch share one handler (pointer events).
  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    stop();
    const el = ref.current;
    const pos = { x: e.clientX, y: e.clientY };

    if (gesture.current) {                       // a second finger joins: pinch
      const G = gesture.current;
      G.pts.set(e.pointerId, pos);
      if (G.pts.size === 2) {
        const [a, b] = [...G.pts.values()], r = el.getBoundingClientRect(), c = tRef.current;
        const mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
        G.pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, k0: c.k, wx: (mx - c.x) / c.k, wy: (my - c.y) / c.k };
        moved.current = true;
      }
      return;
    }

    const G = { pts: new Map([[e.pointerId, pos]]), start: pos, last: pos, slop: e.pointerType === 'touch' ? 8 : 4, pinch: null };
    gesture.current = G;
    moved.current = false;
    panning.current = true;

    const move = (m) => {
      if (!G.pts.has(m.pointerId)) return;
      const p = { x: m.clientX, y: m.clientY };
      G.pts.set(m.pointerId, p);
      if (G.pinch && G.pts.size >= 2) {
        const [a, b] = [...G.pts.values()], r = el.getBoundingClientRect();
        const mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
        const nk = clampK(G.pinch.k0 * (Math.hypot(a.x - b.x, a.y - b.y) / G.pinch.d0));
        setT(fit(el, { k: nk, x: mx - G.pinch.wx * nk, y: my - G.pinch.wy * nk }));
        return;
      }
      if (G.pts.size !== 1) return;
      const dx = p.x - G.last.x, dy = p.y - G.last.y; // measured now, not inside the state updater
      G.last = p;
      if (Math.abs(p.x - G.start.x) + Math.abs(p.y - G.start.y) > G.slop) moved.current = true;
      setT((c) => fit(ref.current, { ...c, x: c.x + dx, y: c.y + dy }));
    };
    const up = (u) => {
      G.pts.delete(u.pointerId);
      if (G.pts.size === 0) {
        panning.current = false;
        gesture.current = null;
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
      } else if (G.pts.size === 1) {              // back to one finger: carry on dragging without a jump
        G.pinch = null;
        G.last = [...G.pts.values()][0];
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  // The view that shows the whole plan, centered.
  const fitTarget = () => fit(ref.current, { k: minK.current, x: 0, y: 0 });

  // The view that frames a rectangle {x, y, w, h} (plan coordinates) in the middle of the screen.
  const viewFor = (b, maxK = 8) => {
    const el = ref.current, cw = el.clientWidth, ch = el.clientHeight, pad = Math.min(70, cw * 0.08);
    const k = Math.min(maxK, Math.max(minK.current, Math.min((cw - pad * 2) / b.w, (ch - pad * 2) / b.h)));
    return fit(el, { k, x: cw / 2 - (b.x + b.w / 2) * k, y: ch / 2 - (b.y + b.h / 2) * k });
  };

  // Smooth glide: zoom changes steadily while the centre of the view moves toward the target.
  const animateTo = (target, ms = 700, onProgress) => {
    stop();
    const el = ref.current, cw = el.clientWidth, ch = el.clientHeight;
    const a = tRef.current;
    const centre = (v) => ({ x: (cw / 2 - v.x) / v.k, y: (ch / 2 - v.y) / v.k });
    const c0 = centre(a), c1 = centre(target);
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / ms);
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; // ease in-out
      const k = a.k * Math.pow(target.k / a.k, e);
      const cx = c0.x + (c1.x - c0.x) * e, cy = c0.y + (c1.y - c0.y) * e;
      setT(p === 1 ? target : { k, x: cw / 2 - cx * k, y: ch / 2 - cy * k });
      if (onProgress) onProgress(e);
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };

  // + / - buttons: zoom around the middle of the screen.
  const zoomBy = (f) => {
    const el = ref.current, cw = el.clientWidth, ch = el.clientHeight, a = tRef.current;
    const nk = clampK(a.k * f), r = nk / a.k;
    animateTo(fit(el, { k: nk, x: cw / 2 - (cw / 2 - a.x) * r, y: ch / 2 - (ch / 2 - a.y) * r }), 250);
  };

  return { ref, t, moved, panning, onPointerDown, animateTo, viewFor, fitTarget, zoomBy };
}
