import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// true once the element has scrolled into view (and stays true)
export function useInView() {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (reduced() || typeof IntersectionObserver === 'undefined') { setSeen(true); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    io.observe(el);
    const show = () => flushSync(() => setSeen(true)); // printing shows everything
    window.addEventListener('beforeprint', show);
    return () => { io.disconnect(); window.removeEventListener('beforeprint', show); };
  }, []);
  return [ref, seen];
}

// Fades and slides its content up when scrolled into view.
export default function Reveal({ as: Tag = 'div', delay = 0, className = '', style, children, ...rest }) {
  const [ref, seen] = useInView();
  return <Tag ref={ref} className={`reveal${seen ? ' in' : ''} ${className}`} style={{ transitionDelay: `${delay}ms`, ...style }} {...rest}>{children}</Tag>;
}

// Text that appears word by word (blur to sharp) when scrolled into view.
export function SplitText({ text, className = '', delay = 0, step = 45 }) {
  const [ref, seen] = useInView();
  return (
    <span ref={ref} className={`split ${className}${seen ? ' in' : ''}`} aria-label={text}>
      {text.split(' ').map((w, i) => (
        <span key={i}><span className="w" aria-hidden="true" style={{ transitionDelay: `${delay + i * step}ms` }}>{w}</span>{' '}</span>
      ))}
    </span>
  );
}

// A number that counts up when scrolled into view (and again when the value changes).
export function CountUp({ value, ms = 900 }) {
  const [ref, seen] = useInView();
  const [n, setN] = useState(0);
  const shown = useRef(0);
  useEffect(() => {
    if (!seen) return undefined;
    if (reduced()) { shown.current = value; setN(value); return undefined; }
    const from = shown.current, t0 = performance.now();
    let raf;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / ms);
      shown.current = Math.round(from + (value - from) * (1 - Math.pow(1 - p, 3)));
      setN(shown.current);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [seen, value]);
  useEffect(() => {
    const onPrint = () => flushSync(() => { shown.current = value; setN(value); });
    window.addEventListener('beforeprint', onPrint);
    return () => window.removeEventListener('beforeprint', onPrint);
  }, [value]);
  return <span ref={ref}>{n}</span>;
}
