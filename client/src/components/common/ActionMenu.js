import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MoreIcon } from '../icons';
import './common.css';

// "⋯" menu button with a popover list. items: [{ key, label, icon, onSelect, danger, href, hidden, divider }]
// Closes on outside click / Esc / selection; focus returns to the trigger; arrow keys move between items.
export default function ActionMenu({ items, label = 'More actions', align = 'right', className = '', triggerClassName = 'cc-ui-iconbtn', icon, onOpenChange }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);
  const wrap = useRef(null);
  const trigger = useRef(null);
  const list = useRef(null);
  const id = useId();

  const set = useCallback((v) => {
    setOpen(v);
    if (!v) setPosition(null);
    onOpenChange?.(v);
  }, [onOpenChange]);
  const close = useCallback((returnFocus = true) => {
    set(false);
    if (returnFocus) trigger.current?.focus();
  }, [set]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!wrap.current?.contains(e.target) && !list.current?.contains(e.target)) set(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const els = [...(list.current?.querySelectorAll('button:not(:disabled)') || [])];
        if (!els.length) return;
        e.preventDefault();
        const i = els.indexOf(document.activeElement);
        const next = e.key === 'ArrowDown' ? (i + 1) % els.length : (i - 1 + els.length) % els.length;
        els[next].focus();
      }
    };
    const onViewportChange = () => set(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    const first = list.current?.querySelector('button:not(:disabled)');
    first?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [open, close, set]);

  useLayoutEffect(() => {
    if (!open || !trigger.current || !list.current) return;
    const anchor = trigger.current.getBoundingClientRect();
    const popover = list.current.getBoundingClientRect();
    const margin = 8;
    const top = window.innerHeight - anchor.bottom >= popover.height + margin
      ? anchor.bottom + 6
      : Math.max(margin, anchor.top - popover.height - 6);
    const requestedLeft = align === 'left' ? anchor.left : anchor.right - popover.width;
    const left = Math.min(Math.max(margin, requestedLeft), window.innerWidth - popover.width - margin);
    setPosition({ top, left });
  }, [align, open]);

  const visible = items.filter((i) => !i.hidden);
  if (!visible.length) return null;

  return (
    <span className={`cc-actmenu ${className}`} ref={wrap} onClick={(e) => e.stopPropagation()}>
      <button ref={trigger} type="button" className={triggerClassName} aria-label={label} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={(e) => { e.preventDefault(); set(!open); }}>
        {icon || <MoreIcon width={18} height={18} aria-hidden="true" />}
      </button>
      {open && createPortal(
        <div
          className={`cc-ui-menu cc-actmenu-pop ${align === 'left' ? 'left' : ''}`}
          role="menu" id={id} ref={list}
          style={{
            position: 'fixed',
            top: position?.top ?? 0,
            left: position?.left ?? 0,
            visibility: position ? 'visible' : 'hidden',
            maxHeight: 'calc(100dvh - 16px)',
            overflowY: 'auto',
            zIndex: 1000,
          }}
        >
          {visible.map((it) => (it.divider ? <hr key={it.key} /> : (
            <button key={it.key} type="button" role="menuitem" className={it.danger ? 'is-danger' : ''} disabled={it.disabled}
              onClick={() => { close(false); it.onSelect?.(); trigger.current?.focus(); }}>
              {it.icon}{it.label}
            </button>
          )))}
        </div>,
        document.body,
      )}
    </span>
  );
}
