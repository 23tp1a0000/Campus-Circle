import { useEffect, useRef, useState } from 'react';

const REDUCE_QUERY = '(prefers-reduced-motion: reduce)';

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia(REDUCE_QUERY).matches;
}

export function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(prefersReducedMotion);
  useEffect(() => {
    const mq = window.matchMedia(REDUCE_QUERY);
    const onChange = () => setReduce(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduce;
}

// Adds class `in` to every [data-rv] element inside `rootRef` once it scrolls
// into view (the CSS keeps them hidden until then).
export function useScrollReveal(rootRef, deps = []) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const els = Array.from(root.querySelectorAll('[data-rv]:not(.in)'));
    if (typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) {
      els.forEach((el) => el.classList.add('in'));
      return undefined;
    }
    // Chrome measures a clip-path'd target as having no area, so "mask" headings
    // (clipped until revealed) are observed through their parent element instead.
    const targets = new Map();
    const make = (threshold, rootMargin) =>
      new IntersectionObserver(
        (entries) =>
          entries.forEach((en) => {
            if (!en.isIntersecting) return;
            (targets.get(en.target) || []).forEach((el) => el.classList.add('in'));
            io.unobserve(en.target);
            io2.unobserve(en.target);
          }),
        { threshold, rootMargin }
      );
    const io = make(0.12, '0px 0px -6% 0px');
    const io2 = make(0, '0px 0px -12% 0px');
    els.forEach((el) => {
      const mask = el.dataset.rv === 'mask' && el.parentElement;
      const t = mask ? el.parentElement : el;
      targets.set(t, [...(targets.get(t) || []), el]);
      (mask ? io2 : io).observe(t);
    });
    const disconnect = () => {
      io.disconnect();
      io2.disconnect();
    };
    return disconnect;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

// React-owned reveal state for elements whose className React re-renders.
// `useScrollReveal` adds `.in` imperatively, which React discards on the next
// render of that element - so anything with a dynamic className needs this.
export function useReveal(deps = []) {
  const ref = useRef(null);
  const [shown, setShown] = useState(() => prefersReducedMotion());

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          setShown(true);
          io.disconnect();
        }),
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return [ref, shown];
}

// Resolves after `ms`, unless cancelled via the returned token check.
export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
