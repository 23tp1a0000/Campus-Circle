import { useEffect, useRef } from 'react';
import { FOCUSABLE } from '../components/common/useDialogFocus';

// Header icon button + anchored preview panel (a rounded sheet under the header on phones).
// Open state is owned by the Header so that only one popover/menu is open at a time.
export default function HeaderPopover({ open, onOpenChange, label, badgeCount = 0, Icon, panelLabel, children }) {
  const wrapRef = useRef(null);
  const btnRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    // Move focus into the panel (first control, else the panel itself).
    const first = panelRef.current?.querySelector(FOCUSABLE);
    (first || panelRef.current)?.focus({ preventScroll: true });
    const onDown = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) onOpenChange(false); };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onOpenChange(false); btnRef.current?.focus(); }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown, { passive: true });
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onOpenChange]);

  const close = (restoreFocus = false) => {
    onOpenChange(false);
    if (restoreFocus) btnRef.current?.focus();
  };

  return (
    <div className="cc-sh-pop" ref={wrapRef}>
      <button
        ref={btnRef}
        type="button"
        className="cc-sh-iconbtn"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label}${badgeCount ? `, ${badgeCount} unread` : ''}`}
        onClick={() => onOpenChange(!open)}
      >
        <Icon width={20} height={20} aria-hidden="true" />
        {badgeCount > 0 && <span className="cc-ui-badge cc-sh-badge" aria-hidden="true">{badgeCount > 9 ? '9+' : badgeCount}</span>}
      </button>
      {open && (
        <div ref={panelRef} className="cc-sh-pop-panel" role="dialog" aria-label={panelLabel || label} tabIndex={-1}>
          {typeof children === 'function' ? children({ close }) : children}
        </div>
      )}
    </div>
  );
}
