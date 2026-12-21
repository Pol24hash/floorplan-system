import { useEffect, useRef, useState } from 'react';

// Wheel up = zoom in, wheel down = zoom out (never smaller than "whole plan visible and centered").
// Hold the left mouse button and drag anywhere on the plan area to move it.
export function useZoomPan(contentW, contentH) {
  const ref = useRef(null);
  const minK = useRef(0.3);
  const [t, setT] = useState({ k: 1, x: 0, y: 0 });
  const moved = useRef(false);
  const panning = useRef(false);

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
      const r = el.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      const step = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      setT(({ k, x, y }) => {
        const nk = Math.min(8, Math.max(minK.current, k * step));
        const f = nk / k;
        return fit(el, { k: nk, x: px - (px - x) * f, y: py - (py - y) * f });
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => { ro.disconnect(); el.removeEventListener('wheel', onWheel); };
  }, [contentW, contentH]);

  const onMouseDown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const sx = e.clientX, sy = e.clientY;
    let lx = sx, ly = sy;
    moved.current = false;
    panning.current = true;
    const move = (m) => {
      const dx = m.clientX - lx, dy = m.clientY - ly; // measured now, not inside the state updater
      lx = m.clientX; ly = m.clientY;
      if (Math.abs(m.clientX - sx) + Math.abs(m.clientY - sy) > 4) moved.current = true;
      setT((p) => fit(ref.current, { ...p, x: p.x + dx, y: p.y + dy }));
    };
    const up = () => {
      panning.current = false;
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  };

  return { ref, t, moved, panning, onMouseDown };
}
