import { useCallback, useEffect, useRef, useState } from 'react';
import categoryIcon from '../dashboard/categoryIcon';
import { ChevronLeftIcon, ChevronRightIcon, GridIcon } from '../icons';
import { categoryArt, shortCategoryName } from '../../utils/categoryArt';
import './explore.css';

// Horizontally scrollable category tiles with scroll-snap, edge fades and arrow buttons.
// "All" is first; the trailing "All categories" tile opens the shared CategoryPicker.
export default function CategoryRail({ categories, activeId, onSelect, onOpenAll }) {
  const scroller = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    measure();
    const el = scroller.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, categories.length]);

  // Bring the selected tile into view (e.g. when arriving with ?category=...).
  useEffect(() => {
    const el = scroller.current?.querySelector('[aria-pressed="true"]');
    if (el && scroller.current) {
      const box = scroller.current;
      const target = el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2;
      box.scrollTo({ left: Math.max(0, target), behavior: 'auto' });
    }
  }, [activeId, categories.length]);

  const page = (dir) => {
    const el = scroller.current;
    if (el) el.scrollBy({ left: dir * Math.max(240, el.clientWidth * 0.8), behavior: 'smooth' });
  };

  return (
    <div className={`mk-rail${edge.start ? '' : ' fade-start'}${edge.end ? '' : ' fade-end'}`}>
      <button type="button" className="mk-rail-arrow left" onClick={() => page(-1)} disabled={edge.start} aria-label="Scroll categories left" tabIndex={edge.start ? -1 : 0}>
        <ChevronLeftIcon width={18} height={18} aria-hidden="true" />
      </button>
      <div className="mk-rail-track" ref={scroller} onScroll={measure} role="group" aria-label="Filter by category">
        <button type="button" className="mk-rail-tile is-all" aria-pressed={!activeId} onClick={() => onSelect('')}>
          <span className="mk-rail-media" aria-hidden="true">
            <span className="mk-rail-fallback"><GridIcon width={22} height={22} /></span>
          </span>
          <span className="mk-rail-body">
            <span className="mk-rail-name">All</span>
            <span className="mk-rail-sub">Everything</span>
          </span>
        </button>
        {categories.map((c) => {
          const Icon = categoryIcon(c.name);
          const active = activeId === c.id;
          const art = categoryArt(c.name);
          const count = c.listing_count || 0;
          return (
            <button key={c.id} type="button" className="mk-rail-tile" aria-pressed={active} onClick={() => onSelect(active ? '' : c.id)} title={c.name}>
              <span className="mk-rail-media" aria-hidden="true">
                {art ? <img src={art} alt="" loading="lazy" /> : <span className="mk-rail-fallback"><Icon width={22} height={22} /></span>}
              </span>
              <span className="mk-rail-body">
                <span className="mk-rail-name">{shortCategoryName(c.name)}</span>
                <span className="mk-rail-sub">{count > 0 ? `${count} live` : 'Browse'}</span>
              </span>
            </button>
          );
        })}
        <button type="button" className="mk-rail-tile is-more" onClick={onOpenAll} aria-haspopup="dialog">
          <span className="mk-rail-media" aria-hidden="true">
            <span className="mk-rail-fallback"><GridIcon width={22} height={22} /></span>
          </span>
          <span className="mk-rail-body">
            <span className="mk-rail-name">More</span>
            <span className="mk-rail-sub">{categories.length} total</span>
          </span>
        </button>
      </div>
      <button type="button" className="mk-rail-arrow right" onClick={() => page(1)} disabled={edge.end} aria-label="Scroll categories right" tabIndex={edge.end ? -1 : 0}>
        <ChevronRightIcon width={18} height={18} aria-hidden="true" />
      </button>
    </div>
  );
}
