import { useEffect, useState } from 'react';

const reduced = () =>
  typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Animates 0 -> target with an ease-out curve. Instant under reduced motion.
export default function useCountUp(target, duration = 900) {
  const end = Number.isFinite(Number(target)) ? Number(target) : 0;
  const [value, setValue] = useState(() => (reduced() ? end : 0));

  useEffect(() => {
    if (reduced() || end === 0) {
      setValue(end);
      return undefined;
    }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      setValue(Math.round(end * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [end, duration]);

  return value;
}
