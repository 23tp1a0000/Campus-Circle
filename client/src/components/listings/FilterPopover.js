import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FilterIcon, XIcon } from '../icons';
import { FOCUSABLE } from '../common/useDialogFocus';
import { CONDITIONS, CONDITION_LABELS } from '../marketplace/constants';
import './explore.css';

// Filters render in a body portal so the app shell's scroll viewport cannot clip them.
export default function FilterPopover({ condition, minPrice, maxPrice, activeCount, onApply, onReset }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ condition, min: minPrice, max: maxPrice });
  const [panelPosition, setPanelPosition] = useState(null);
  const wrapRef = useRef(null);
  const btnRef = useRef(null);
  const panelRef = useRef(null);

  const invalid = draft.min !== '' && draft.max !== '' && Number(draft.min) > Number(draft.max);

  const close = (restore = true) => {
    setOpen(false);
    setPanelPosition(null);
    if (restore) btnRef.current?.focus();
  };

  useLayoutEffect(() => {
    if (!open) return undefined;

    const placePanel = () => {
      const trigger = btnRef.current;
      const panel = panelRef.current;
      if (!trigger || !panel) return;

      if (window.matchMedia('(max-width: 640px)').matches) {
        setPanelPosition({ mobile: true });
        return;
      }

      const triggerRect = trigger.getBoundingClientRect();
      const panelRect = panel.getBoundingClientRect();
      const content = document.querySelector('.cc-sh-content, .cc-guest-content');
      const contentRect = content?.getBoundingClientRect();
      // Stay inside the page's content column, which begins after the fixed
      // navigation rail, and leave a little breathing room at either edge.
      const safeLeft = Math.max(12, (contentRect?.left ?? 0) + 12);
      const safeRight = Math.min(window.innerWidth - 12, (contentRect?.right ?? window.innerWidth) - 12);
      const availableWidth = Math.max(1, safeRight - safeLeft);
      const width = Math.min(360, availableWidth, window.innerWidth - 24);
      const left = Math.min(Math.max(triggerRect.left, safeLeft), safeRight - width);
      const below = triggerRect.bottom + 10;
      const above = triggerRect.top - panelRect.height - 10;
      const top = below + panelRect.height <= window.innerHeight - 12
        ? below
        : above >= 12
          ? above
          : Math.max(12, window.innerHeight - panelRect.height - 12);
      setPanelPosition({ left, top, width });
    };

    placePanel();
    window.addEventListener('resize', placePanel);
    window.addEventListener('scroll', placePanel, true);
    return () => {
      window.removeEventListener('resize', placePanel);
      window.removeEventListener('scroll', placePanel, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    setDraft({ condition, min: minPrice, max: maxPrice });
    panelRef.current?.querySelector(FOCUSABLE)?.focus({ preventScroll: true });
    const onDown = (event) => {
      if (wrapRef.current?.contains(event.target) || panelRef.current?.contains(event.target)) return;
      setOpen(false);
      setPanelPosition(null);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
    // close() intentionally restores focus to the filter trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const toggle = () => {
    if (open) {
      close();
      return;
    }
    setDraft({ condition, min: minPrice, max: maxPrice });
    setPanelPosition(null);
    setOpen(true);
  };

  const apply = (event) => {
    event.preventDefault();
    if (invalid) return;
    onApply({ condition: draft.condition, min_price: draft.min, max_price: draft.max });
    close();
  };

  return (
    <div className="mk-fpop" ref={wrapRef}>
      <button ref={btnRef} type="button" className="cc-ui-btn ghost mk-fbtn" aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? 'mk-fpop-panel' : undefined} onClick={toggle}>
        <FilterIcon width={17} height={17} aria-hidden="true" /> Filters
        {activeCount > 0 && <span className="cc-ui-badge" style={{ background: 'var(--cc-brand)' }} aria-label={`${activeCount} active`}>{activeCount}</span>}
      </button>
      {open && createPortal(
        <>
          <div className="mk-fpop-scrim" aria-hidden="true" onClick={() => close(false)} />
          <form
            ref={panelRef}
            id="mk-fpop-panel"
            className={`mk-fpop-panel${panelPosition?.mobile ? ' is-mobile-sheet' : ''}`}
            role="dialog"
            aria-label="Filters"
            onSubmit={apply}
            style={panelPosition?.mobile
              ? { visibility: 'visible' }
              : {
                position: 'fixed',
                top: panelPosition?.top ?? 0,
                left: panelPosition?.left ?? 0,
                width: panelPosition?.width ?? 360,
                visibility: panelPosition ? 'visible' : 'hidden',
              }}
          >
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
                <input type="number" min="0" inputMode="numeric" className="cc-ui-input" placeholder="Min" aria-label="Minimum price" value={draft.min} aria-invalid={invalid} onChange={(event) => setDraft((d) => ({ ...d, min: event.target.value }))} />
                <span aria-hidden="true">–</span>
                <input type="number" min="0" inputMode="numeric" className="cc-ui-input" placeholder="Max" aria-label="Maximum price" value={draft.max} aria-invalid={invalid} onChange={(event) => setDraft((d) => ({ ...d, max: event.target.value }))} />
              </div>
              {invalid && <span className="cc-ui-error" role="alert">Minimum must not exceed maximum.</span>}
            </fieldset>
            <div className="mk-fpop-foot">
              <button type="button" className="cc-ui-btn ghost sm" onClick={() => { onReset(); close(); }}>Reset</button>
              <button type="submit" className="cc-ui-btn sm" disabled={invalid}>Apply filters</button>
            </div>
          </form>
        </>,
        document.body,
      )}
    </div>
  );
}
