import { useEffect, useRef, useState } from 'react';

// IntersectionObserver-based "fade up on scroll" used across the landing page.
// Honours prefers-reduced-motion by skipping the observer and rendering the
// section fully visible immediately (see spec: "respect prefers-reduced-motion").
export default function useInViewReveal(options = {}) {
  const ref = useRef(null);
  const prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [inView, setInView] = useState(prefersReducedMotion);

  useEffect(() => {
    if (prefersReducedMotion || !ref.current) return undefined;
    const node = ref.current;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, ...options }
    );
    observer.observe(node);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return [ref, inView];
}
