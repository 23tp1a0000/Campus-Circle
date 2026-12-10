import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createReport } from '../../services/reportService';
import { getErrorCode, getErrorMessage } from '../../utils/apiError';
import useDialogFocus from '../common/useDialogFocus';
import { AlertTriangleIcon, CheckCircleIcon, FlagIcon, XIcon } from '../icons';
import './studentReportModal.css';

const REASONS = [
  { value: 'SPAM', label: 'Spam or misleading listing', detail: 'Repeated, deceptive, or irrelevant activity' },
  { value: 'PROHIBITED_ITEM', label: 'Prohibited or unsafe item', detail: 'An item that may put students at risk' },
  { value: 'SCAM', label: 'Scam or suspicious behavior', detail: 'Pressure, payment fraud, or impersonation' },
  { value: 'HARASSMENT', label: 'Harassment or inappropriate conduct', detail: 'Threatening, abusive, or unwelcome behavior' },
  { value: 'OTHER', label: 'Other issue', detail: 'Something else the campus team should review' },
];

export default function StudentReportModal({ open, student, onClose, onSubmitted }) {
  const dialogRef = useRef(null);
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(null);
  const reasonGroupId = useId();
  const busyRef = useRef(busy);
  const onCloseRef = useRef(onClose);
  busyRef.current = busy;
  onCloseRef.current = onClose;

  const close = useCallback(() => {
    if (busyRef.current) return;
    setReason('');
    setDetails('');
    setError('');
    setSubmitted(null);
    onCloseRef.current?.();
  }, []);
  useDialogFocus(open, dialogRef, close, '[data-autofocus]');

  useEffect(() => {
    if (!submitted) return undefined;
    const timer = window.setTimeout(close, 2600);
    return () => window.clearTimeout(timer);
  }, [submitted, close]);

  if (!open) return null;

  const submit = async (event) => {
    event.preventDefault();
    if (!reason) {
      setError('Choose a reason so our campus team knows what to review.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const report = await createReport({
        reported_user_id: student.id,
        reason,
        description: details.trim() || null,
      });
      setSubmitted(report);
      onSubmitted?.(report);
    } catch (err) {
      setError(getErrorCode(err) === 'already_reported'
        ? 'You already have an open report for this student. Our team is reviewing it.'
        : getErrorMessage(err, 'We couldn’t submit your report. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      className="sp-report-backdrop"
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}
    >
      <section
        ref={dialogRef}
        className="sp-report-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sp-report-title"
        aria-describedby="sp-report-subtitle"
      >
        {submitted ? (
          <div className="sp-report-success" role="status" aria-live="polite">
            <button type="button" className="sp-report-close" aria-label="Close report confirmation" onClick={close}>
              <XIcon width={17} height={17} />
            </button>
            <span className="sp-report-success-icon"><CheckCircleIcon width={24} height={24} /></span>
            <span className="sp-report-eyebrow">Campus safety team</span>
            <h2 id="sp-report-title">Report received</h2>
            <p id="sp-report-subtitle">Thank you for helping keep CampusCircle safe. Your report is private and has been added to the moderator queue.</p>
            <div className="sp-report-case"><small>CASE REFERENCE</small><strong>{String(submitted.id).slice(0, 8).toUpperCase()}</strong></div>
            <span className="sp-report-auto-close">This window will close shortly.</span>
          </div>
        ) : (
          <>
            <header className="sp-report-header">
              <span className="sp-report-warning-icon"><AlertTriangleIcon width={20} height={20} /></span>
              <div className="sp-report-heading-copy">
                <span className="sp-report-eyebrow">Private to campus moderators</span>
                <h2 id="sp-report-title">Report student</h2>
                <p id="sp-report-subtitle">Tell us what happened. Your report is handled confidentially.</p>
              </div>
              <button type="button" className="sp-report-close" aria-label="Close report dialog" data-autofocus onClick={close} disabled={busy}>
                <XIcon width={17} height={17} />
              </button>
            </header>
            <form className="sp-report-form" onSubmit={submit} aria-busy={busy} noValidate>
              <fieldset className="sp-report-reasons" disabled={busy}>
                <legend id={reasonGroupId}>What best describes the issue?</legend>
                <div className="sp-report-reason-list" role="radiogroup" aria-labelledby={reasonGroupId}>
                  {REASONS.map((option) => (
                    <label key={option.value} className={`sp-report-reason${reason === option.value ? ' is-selected' : ''}`}>
                      <input
                        type="radio"
                        name={`student-report-reason-${reasonGroupId}`}
                        value={option.value}
                        checked={reason === option.value}
                        onChange={() => { setReason(option.value); setError(''); }}
                      />
                      <span className="sp-report-radio" aria-hidden="true" />
                      <span className="sp-report-reason-copy"><strong>{option.label}</strong><small>{option.detail}</small></span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="sp-report-details">
                <label htmlFor={`${reasonGroupId}-details`}>Additional details <span>Optional</span></label>
                <textarea
                  id={`${reasonGroupId}-details`}
                  value={details}
                  onChange={(event) => setDetails(event.target.value)}
                  maxLength={500}
                  rows={4}
                  placeholder="Share anything that may help us review this report."
                  disabled={busy}
                  aria-describedby={`${reasonGroupId}-count`}
                />
                <small id={`${reasonGroupId}-count`} className="sp-report-count" aria-live="polite">{details.length} / 500</small>
              </div>
              {error && <p className="sp-report-error" role="alert">{error}</p>}
              <footer className="sp-report-footer">
                <button type="button" className="sp-report-cancel" onClick={close} disabled={busy}>Cancel</button>
                <button type="submit" className="sp-report-submit" disabled={busy}>
                  <FlagIcon width={15} height={15} /> {busy ? 'Submitting…' : 'Submit report'}
                </button>
              </footer>
            </form>
          </>
        )}
      </section>
    </div>,
    document.body,
  );
}
