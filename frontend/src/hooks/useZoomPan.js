import { useEffect, useRef, useState } from 'react';

// Wheel up = zoom in, wheel down = zoom out (never smaller than "whole plan visible and centered").
// Hold the left mouse button and drag anywhere on the plan area to move it.
// animateTo() glides the view to a target (used for the project zoom).
export function useZoomPan(contentW, contentH) {
  const ref = useRef(null);
  const minK = useRef(0.3);
  const raf = useRef(0);
  const [t, setT] = useState({ k: 1, x: 0, y: 0 });
  const tRef = useRef(t);
  tRef.current = t;
  const moved = useRef(false);
  const panning = useRef(false);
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
    return () => { ro.disconnect(); el.removeEventListener('wheel', onWheel); stop(); };
  }, [contentW, contentH]);

  const onMouseDown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    stop();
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

  // The view that shows the whole plan, centered.
  const fitTarget = () => fit(ref.current, { k: minK.current, x: 0, y: 0 });

  // The view that frames a rectangle {x, y, w, h} (plan coordinates) in the middle of the screen.
  const viewFor = (b) => {
    const el = ref.current, cw = el.clientWidth, ch = el.clientHeight, pad = 70;
    const k = Math.min(8, Math.max(minK.current, Math.min((cw - pad * 2) / b.w, (ch - pad * 2) / b.h)));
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

  return { ref, t, moved, panning, onMouseDown, animateTo, viewFor, fitTarget };
}
