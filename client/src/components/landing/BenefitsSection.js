import { useEffect, useRef } from 'react';
import { Icon } from './Icon';
import { prefersReducedMotion } from './hooks';

const BENEFITS = [
  ['Save Money.', 'Discover affordable pre-owned academic essentials and reduce unnecessary spending.', 'wallet'],
  ['Make Money.', 'Give unused college equipment a second life by listing it for other students.', 'tag'],
  ['Campus Convenience.', 'Connect with fellow students and arrange convenient exchanges within your campus community.', 'users'],
  ['Sustainable Reuse.', 'Encourage reuse and reduce waste by passing useful academic items to another student.', 'leaf'],
];

export default function BenefitsSection() {
  const listRef = useRef(null);

  // a row lights up while it crosses the middle of the viewport
  useEffect(() => {
    const rows = Array.from(listRef.current?.querySelectorAll('.brow') || []);
    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      rows.forEach((r) => r.classList.add('act'));
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => en.target.classList.toggle('act', en.isIntersecting)),
      { rootMargin: '-42% 0px -42% 0px' }
    );
    rows.forEach((r) => io.observe(r));
    return () => io.disconnect();
  }, []);

  return (
    <section className="sec white" id="benefits" aria-labelledby="benefits-title">
      <div className="wrap">
        <div className="sh center">
          <span className="eb" data-rv><Icon name="wallet" />Benefits</span>
          <h2 className="h2" id="benefits-title" data-rv="mask">Everything Students Need, In One Circle.</h2>
        </div>
        <div ref={listRef}>
          {BENEFITS.map(([title, text, icon], i) => (
            <div className="brow" data-rv style={{ '--i': i }} key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
              <Icon name={icon} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
