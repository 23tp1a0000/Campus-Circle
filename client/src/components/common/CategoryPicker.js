import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { createPortal } from 'react-dom';
import categoryIcon from '../dashboard/categoryIcon';
import useDialogFocus from './useDialogFocus';
import { SearchIcon, XIcon } from '../icons';
import './common.css';

// Full category grid with search. Modal on desktop, bottom sheet on phones.
// Each tile links to /marketplace?category=<id> (or calls onSelect when given).
export default function CategoryPicker({ open, categories = [], activeId = '', onClose, onSelect }) {
  const [query, setQuery] = useState('');
  const ref = useRef(null);
  useDialogFocus(open, ref, onClose, 'input[type="search"]');

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? categories.filter((c) => c.name.toLowerCase().includes(q)) : categories;
  }, [categories, query]);

  if (!open) return null;
  return createPortal(
    <div className="cc-picker-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div ref={ref} className="cc-picker" role="dialog" aria-modal="true" aria-labelledby="cc-picker-title">
        <div className="cc-picker-head">
          <div>
            <h2 id="cc-picker-title">All categories</h2>
            <p>{categories.length} {categories.length === 1 ? 'category' : 'categories'} on your campus</p>
          </div>
          <button type="button" className="cc-ui-iconbtn" onClick={onClose} aria-label="Close categories"><XIcon width={20} height={20} aria-hidden="true" /></button>
        </div>
        <div className="cc-picker-search">
          <div className="cc-ui-searchfield">
            <SearchIcon width={18} height={18} aria-hidden="true" />
            <input type="search" className="cc-ui-input" placeholder="Search categories" aria-label="Search categories" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>
        <div className="cc-picker-body">
          {shown.length === 0 ? (
            <p className="cc-picker-empty" role="status">{categories.length === 0 ? 'No categories available yet.' : `No category matches “${query.trim()}”.`}</p>
          ) : (
            <ul className="cc-picker-grid">
              {shown.map((c) => {
                const Icon = categoryIcon(c.name);
                const body = (
                  <>
                    <span className="cc-picker-icon" aria-hidden="true"><Icon width={19} height={19} /></span>
                    <span><strong>{c.name}</strong>{c.listing_count != null && <small>{c.listing_count} listing{c.listing_count === 1 ? '' : 's'}</small>}</span>
                  </>
                );
                return (
                  <li key={c.id}>
                    {onSelect ? (
                      <button type="button" className={`cc-picker-item${activeId === c.id ? ' is-active' : ''}`} onClick={() => onSelect(c)}>{body}</button>
                    ) : (
                      <Link to={`/marketplace?category=${c.id}`} className={`cc-picker-item${activeId === c.id ? ' is-active' : ''}`} onClick={onClose}>{body}</Link>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
