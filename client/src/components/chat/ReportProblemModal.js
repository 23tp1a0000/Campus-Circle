import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createReport } from '../../services/reportService';
import { getErrorCode, getErrorMessage } from '../../utils/apiError';
import useDialogFocus from '../common/useDialogFocus';
import { AlertTriangleIcon, CheckCircleIcon, FlagIcon, XIcon } from '../icons';
import './reportProblemModal.css';

const REASONS = [
  { value: 'SPAM', label: 'Spam or misleading messages' },
  { value: 'SCAM', label: 'Scam or suspicious payment request' },
  { value: 'HARASSMENT', label: 'Harassment or inappropriate behavior' },
  { value: 'PROHIBITED_ITEM', label: 'Prohibited or unsafe item' },
  { value: 'OTHER', label: 'Other issue' },
];

export default function ReportProblemModal({ open, user, onClose }) {
  const dialogRef = useRef(null);
  const reasonGroupId = useId();
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const busyRef = useRef(busy);
  const onCloseRef = useRef(onClose);
  busyRef.current = busy;
  onCloseRef.current = onClose;

  const close = useCallback(() => {
    if (busyRef.current) return;
    setReason('');
    setDetails('');
    setError('');
    setSubmitted(false);
    onCloseRef.current?.();
  }, []);
  useDialogFocus(open, dialogRef, close, '[data-autofocus]');

  useEffect(() => {
    if (!submitted) return undefined;
    const timer = window.setTimeout(close, 1500);
    return () => window.clearTimeout(timer);
  }, [submitted, close]);

  if (!open || !user) return null;

  const submit = async (event) => {
    event.preventDefault();
    if (!reason) {
      setError('Select a reason before submitting your report.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await createReport({
        reported_user_id: user.id,
        reason,
        description: details.trim() || null,
      });
      setSubmitted(true);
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
      className="cc-report-problem-overlay"
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}
    >
      <section
        ref={dialogRef}
        className="cc-report-problem-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cc-report-problem-title"
        aria-describedby="cc-report-problem-description"
      >
        {submitted ? (
          <div className="cc-report-problem-success" role="status" aria-live="polite">
            <span className="cc-report-problem-success-icon"><CheckCircleIcon width={27} height={27} /></span>
            <h2 id="cc-report-problem-title">Report submitted</h2>
            <p id="cc-report-problem-description">Thank you for helping keep our campus community safe.</p>
          </div>
        ) : (
          <>
            <header className="cc-report-problem-header">
              <span className="cc-report-problem-badge" aria-hidden="true"><AlertTriangleIcon width={18} height={18} /></span>
              <div className="cc-report-problem-heading">
                <h2 id="cc-report-problem-title">Report a Problem</h2>
                <p id="cc-report-problem-description">Help keep CampusCircle safe. Reports are confidential.</p>
              </div>
              <button type="button" className="cc-report-problem-close" data-autofocus aria-label="Close report dialog" onClick={close} disabled={busy}>
                <XIcon width={17} height={17} />
              </button>
            </header>
            <form onSubmit={submit} noValidate aria-busy={busy}>
              <div className="cc-report-problem-body">
                <p className="cc-report-target"><span>Reporting:</span> <strong>{user.full_name || 'Student'}</strong></p>
                <fieldset className="cc-report-reasons" disabled={busy}>
                  <legend id={reasonGroupId}>What best describes the problem?</legend>
                  <div className="cc-report-reason-list" role="radiogroup" aria-labelledby={reasonGroupId}>
                    {REASONS.map((option) => (
                      <label key={option.value} className={`cc-report-reason${reason === option.value ? ' is-selected' : ''}`}>
                        <input
                          type="radio"
                          name={`chat-report-reason-${reasonGroupId}`}
                          value={option.value}
                          checked={reason === option.value}
                          onChange={() => { setReason(option.value); setError(''); }}
                        />
                        <span className="cc-report-radio-mark" aria-hidden="true" />
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="cc-report-details">
                  <label htmlFor={`${reasonGroupId}-details`}>Additional details <span>Optional</span></label>
                  <textarea
                    id={`${reasonGroupId}-details`}
                    rows={3}
                    maxLength={500}
                    value={details}
                    onChange={(event) => setDetails(event.target.value)}
                    placeholder="Share any details that could help our team review this."
                    disabled={busy}
                    aria-describedby={`${reasonGroupId}-count`}
                  />
                  <small id={`${reasonGroupId}-count`} aria-live="polite">{details.length}/500</small>
                </div>
                {error && <p className="cc-report-error" role="alert">{error}</p>}
              </div>
              <footer className="cc-report-problem-footer">
                <button type="button" className="cc-report-cancel" onClick={close} disabled={busy}>Cancel</button>
                <button type="submit" className="cc-report-submit" disabled={busy || !reason}>
                  <FlagIcon width={15} height={15} /> {busy ? 'Submitting…' : 'Submit Report'}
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
