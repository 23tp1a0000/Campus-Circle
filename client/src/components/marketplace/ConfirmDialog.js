import { useRef } from 'react';
import { createPortal } from 'react-dom';
import useDialogFocus from '../common/useDialogFocus';
import './marketplace.css';

// Accessible confirmation: role=dialog, focus trap, Esc to close, focus returns to the opener.
// `children` renders between the message and the buttons (e.g. an explanatory list).
export default function ConfirmDialog({
  open, title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel',
  danger = false, busy = false, error = '', onConfirm, onCancel, children,
}) {
  const ref = useRef(null);
  useDialogFocus(open, ref, () => { if (!busy) onCancel?.(); }, '[data-autofocus]');

  if (!open) return null;
  return createPortal(
    <div className="mk-modal-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onCancel?.(); }}>
      <div ref={ref} className="mk-modal cc-ui-card" role="alertdialog" aria-modal="true" aria-labelledby="mk-modal-title" aria-describedby="mk-modal-msg">
        <h2 id="mk-modal-title">{title}</h2>
        <p id="mk-modal-msg">{message}</p>
        {children}
        {error && <div className="cc-ui-alert error" role="alert">{error}</div>}
        <div className="mk-row mk-modal-actions">
          <button data-autofocus type="button" className="cc-ui-btn ghost" onClick={onCancel} disabled={busy}>{cancelLabel}</button>
          <button type="button" className={`cc-ui-btn${danger ? ' solid-danger' : ''}`} onClick={onConfirm} disabled={busy}>
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
