import { useEffect, useRef, useState } from 'react';
import { FilterIcon, XIcon } from '../icons';
import { FOCUSABLE } from '../common/useDialogFocus';
import { CONDITIONS, CONDITION_LABELS } from '../marketplace/constants';
import './explore.css';

// "Filters" button + popover (bottom sheet on phones) for Condition and Price.
export default function FilterPopover({ condition, minPrice, maxPrice, activeCount, onApply, onReset }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ condition, min: minPrice, max: maxPrice });
  const wrapRef = useRef(null);
  const btnRef = useRef(null);
  const panelRef = useRef(null);

  const invalid = draft.min !== '' && draft.max !== '' && Number(draft.min) > Number(draft.max);

  const close = (restore = true) => { setOpen(false); if (restore) btnRef.current?.focus(); };

  useEffect(() => {
    if (!open) return undefined;
    setDraft({ condition, min: minPrice, max: maxPrice });
    panelRef.current?.querySelector(FOCUSABLE)?.focus();
    const onDown = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); btnRef.current?.focus(); } };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const apply = (e) => {
    e.preventDefault();
    if (invalid) return;
    onApply({ condition: draft.condition, min_price: draft.min, max_price: draft.max });
    close();
  };

  return (
    <div className="mk-fpop" ref={wrapRef}>
      <button ref={btnRef} type="button" className="cc-ui-btn ghost mk-fbtn" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <FilterIcon width={17} height={17} aria-hidden="true" /> Filters
        {activeCount > 0 && <span className="cc-ui-badge" style={{ background: 'var(--cc-brand)' }} aria-label={`${activeCount} active`}>{activeCount}</span>}
      </button>
      {open && (
        <>
          <div className="mk-fpop-scrim" aria-hidden="true" onClick={() => close(false)} />
          <form ref={panelRef} className="mk-fpop-panel" role="dialog" aria-label="Filters" onSubmit={apply}>
            <div className="mk-fpop-head">
              <h2>Filters</h2>
              <button type="button" className="cc-ui-iconbtn" onClick={() => close()} aria-label="Close filters"><XIcon width={18} height={18} aria-hidden="true" /></button>
            </div>
            <fieldset className="mk-fieldset">
              <legend className="cc-ui-label">Condition</legend>
              <div className="mk-row" role="group" aria-label="Condition">
                <button type="button" className="cc-ui-pill-btn" aria-pressed={!draft.condition} onClick={() => setDraft((d) => ({ ...d, condition: '' }))}>Any</button>
                {CONDITIONS.map((c) => (
                  <button key={c} type="button" className="cc-ui-pill-btn" aria-pressed={draft.condition === c} onClick={() => setDraft((d) => ({ ...d, condition: d.condition === c ? '' : c }))}>{CONDITION_LABELS[c]}</button>
                ))}
              </div>
            </fieldset>
            <fieldset className="mk-fieldset">
              <legend className="cc-ui-label">Price (₹)</legend>
              <div className="mk-pricerow">
                <input type="number" min="0" inputMode="numeric" className="cc-ui-input" placeholder="Min" aria-label="Minimum price" value={draft.min} aria-invalid={invalid} onChange={(e) => setDraft((d) => ({ ...d, min: e.target.value }))} />
                <span aria-hidden="true">–</span>
                <input type="number" min="0" inputMode="numeric" className="cc-ui-input" placeholder="Max" aria-label="Maximum price" value={draft.max} aria-invalid={invalid} onChange={(e) => setDraft((d) => ({ ...d, max: e.target.value }))} />
              </div>
              {invalid && <span className="cc-ui-error" role="alert">Minimum must not exceed maximum.</span>}
            </fieldset>
            <div className="mk-fpop-foot">
              <button type="button" className="cc-ui-btn ghost sm" onClick={() => { onReset(); close(); }}>Reset</button>
              <button type="submit" className="cc-ui-btn sm" disabled={invalid}>Apply filters</button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
