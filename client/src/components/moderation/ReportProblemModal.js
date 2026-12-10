import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../common/Toast';
import useDialogFocus from '../common/useDialogFocus';
import { createSafetyIncident } from '../../services/reportService';
import { getErrorMessage } from '../../utils/apiError';
import { AlertTriangleIcon, CheckCircleIcon, FlagIcon, XIcon } from '../icons';
import '../profile/studentReportModal.css';
import './reportProblemModal.css';

const CATEGORIES = [
  { value: 'BUG', label: 'Bug or interface issue', detail: 'A page, button, or feature isn’t working as expected.' },
  { value: 'SCAM_FAKE_LISTING', label: 'Listing or marketplace issue', detail: 'A suspicious, misleading, or inaccurate listing.' },
  { value: 'HARASSMENT', label: 'Message or user behavior', detail: 'Harassment, inappropriate messages, or impersonation.' },
  { value: 'NO_SHOW_UNSAFE_MEETUP', label: 'Payment or unsafe exchange', detail: 'Payment pressure, an unsafe meetup, or a no-show.' },
  { value: 'PROHIBITED_ITEM', label: 'Prohibited or unsafe item', detail: 'An item that may put students at risk.' },
  { value: 'OTHER', label: 'Something else', detail: 'Another product or safety concern for our team.' },
];
const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EVIDENCE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

function cleanContextValue(value, maxLength = 64) {
  return String(value || '').replace(/[;|\n\r]/g, ' ').trim().slice(0, maxLength);
}

function makeTargetReference(reference, location, currentUser, context) {
  const contextFields = [
    `page:${cleanContextValue(`${location.pathname}${location.search}`, 50)}`,
    context.conversationId ? `chat:${cleanContextValue(context.conversationId)}` : '',
    context.listingId ? `listing:${cleanContextValue(context.listingId)}` : '',
    context.userId ? `user:${cleanContextValue(context.userId)}` : '',
    currentUser?.id ? `reporter:${cleanContextValue(currentUser.id)}` : '',
    currentUser?.college?.name ? `college:${cleanContextValue(currentUser.college.name, 28)}` : '',
  ].filter(Boolean);
  const contextReference = contextFields.join('; ');
  const manualReference = reference.trim() ? `; ref:${cleanContextValue(reference, 45)}` : '';
  return `${contextReference}${manualReference}`.slice(0, 300) || null;
}

function caseReference(report) {
  const id = String(report?.id || '').replaceAll('-', '').slice(0, 8).toUpperCase();
  return id ? `CC-${id}` : 'CC-PENDING';
}

export default function ReportProblemModal({
  open,
  initialReference = '',
  context = {},
  onClose,
  onSubmitted,
  onViewReports,
}) {
  const dialogRef = useRef(null);
  const fileRef = useRef(null);
  const successTitleRef = useRef(null);
  const reasonGroupId = useId();
  const location = useLocation();
  const { currentUser } = useAuth();
  const toast = useToast();
  const [category, setCategory] = useState('');
  const [reference, setReference] = useState(initialReference);
  const [details, setDetails] = useState('');
  const [evidence, setEvidence] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(null);
  const busyRef = useRef(busy);
  const onCloseRef = useRef(onClose);
  busyRef.current = busy;
  onCloseRef.current = onClose;

  const close = useCallback(() => {
    if (busyRef.current) return;
    setCategory('');
    setReference('');
    setDetails('');
    setEvidence(null);
    setError('');
    setSubmitted(null);
    onCloseRef.current?.();
  }, []);
  useDialogFocus(open, dialogRef, close, '[data-autofocus]');

  useEffect(() => {
    if (!open) return;
    setCategory('');
    setReference(initialReference);
    setDetails('');
    setEvidence(null);
    setError('');
    setSubmitted(null);
  }, [open, initialReference]);

  useEffect(() => {
    if (submitted) successTitleRef.current?.focus({ preventScroll: true });
  }, [submitted]);

  if (!open) return null;

  const chooseEvidence = (file) => {
    if (!file) return;
    if (!ALLOWED_EVIDENCE_TYPES.has(file.type) || file.size > MAX_EVIDENCE_BYTES) {
      setEvidence(null);
      setError('Choose a PNG, JPG, or WebP screenshot smaller than 5 MB.');
      return;
    }
    setError('');
    setEvidence(file);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!category) {
      setError('Choose a category so our team knows what to review.');
      return;
    }
    const trimmedDetails = details.trim();
    if (trimmedDetails && trimmedDetails.length < 8) {
      setError('Add at least 8 characters of detail, or leave the field blank.');
      return;
    }

    setBusy(true);
    setError('');
    const payload = new FormData();
    payload.append('category', category);
    if (trimmedDetails) payload.append('description', trimmedDetails);
    const targetReference = makeTargetReference(reference, location, currentUser, context);
    if (targetReference) payload.append('target_reference', targetReference);
    if (evidence) payload.append('evidence', evidence);

    try {
      const report = await createSafetyIncident(payload);
      setSubmitted(report);
      onSubmitted?.(report);
      toast.success('Your report was submitted securely.');
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Your report could not be submitted. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div className="sp-report-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) close();
    }}>
      <section
        ref={dialogRef}
        className="sp-report-dialog cc-problem-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cc-problem-title"
        aria-describedby="cc-problem-subtitle"
      >
        {submitted ? (
          <div className="sp-report-success" role="status" aria-live="polite">
            <button type="button" className="sp-report-close" aria-label="Close report confirmation" onClick={close}>
              <XIcon width={17} height={17} />
            </button>
            <span className="sp-report-success-icon"><CheckCircleIcon width={24} height={24} /></span>
            <span className="sp-report-eyebrow">Campus safety team</span>
            <h2 id="cc-problem-title" ref={successTitleRef} tabIndex={-1}>Report received</h2>
            <p id="cc-problem-subtitle">Thank you for helping improve CampusCircle. Your report is private and has been added to the moderation queue.</p>
            <div className="sp-report-case"><small>CASE REFERENCE</small><strong>{caseReference(submitted)}</strong></div>
            <div className="sp-report-confirm-actions">
              {onViewReports && <button type="button" className="sp-report-cancel" onClick={() => { close(); onViewReports(); }}>View my reports</button>}
              <button type="button" className="sp-report-submit" onClick={close}>Done</button>
            </div>
          </div>
        ) : (
          <>
            <header className="sp-report-header">
              <span className="sp-report-warning-icon" aria-hidden="true"><AlertTriangleIcon width={20} height={20} /></span>
              <div className="sp-report-heading-copy">
                <span className="sp-report-eyebrow">Private to campus moderators</span>
                <h2 id="cc-problem-title">Report a problem</h2>
                <p id="cc-problem-subtitle">Choose a category and tell us what happened. Page and related account context are attached automatically.</p>
              </div>
              <button type="button" className="sp-report-close" data-autofocus aria-label="Close report dialog" onClick={close} disabled={busy}>
                <XIcon width={17} height={17} />
              </button>
            </header>
            <form className="sp-report-form" onSubmit={submit} noValidate aria-busy={busy}>
              <fieldset className="sp-report-reasons" disabled={busy}>
                <legend id={reasonGroupId}>What best describes the problem?</legend>
                <div className="sp-report-reason-list" role="radiogroup" aria-labelledby={reasonGroupId}>
                  {CATEGORIES.map((option) => (
                    <label key={option.value} className={`sp-report-reason${category === option.value ? ' is-selected' : ''}`}>
                      <input
                        type="radio"
                        name={`problem-category-${reasonGroupId}`}
                        value={option.value}
                        checked={category === option.value}
                        onChange={() => { setCategory(option.value); setError(''); }}
                      />
                      <span className="sp-report-radio" aria-hidden="true" />
                      <span className="sp-report-reason-copy"><strong>{option.label}</strong><small>{option.detail}</small></span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="sp-report-details cc-problem-extra">
                <label htmlFor={`${reasonGroupId}-reference`}>Listing or profile reference <span>Optional</span></label>
                <input
                  id={`${reasonGroupId}-reference`}
                  value={reference}
                  onChange={(event) => setReference(event.target.value)}
                  maxLength={100}
                  placeholder="Paste a listing URL or @student handle"
                  autoComplete="off"
                  disabled={busy}
                />
                <label htmlFor={`${reasonGroupId}-details`}>Additional details <span>Optional · 1000 characters max</span></label>
                <textarea
                  id={`${reasonGroupId}-details`}
                  rows={4}
                  value={details}
                  onChange={(event) => { setDetails(event.target.value); setError(''); }}
                  maxLength={1000}
                  placeholder="Share details that will help the team review this. Don’t include passwords or one-time codes."
                  disabled={busy}
                  aria-describedby={`${reasonGroupId}-count`}
                />
                <small id={`${reasonGroupId}-count`} className="sp-report-count" aria-live="polite">{details.length} / 1000</small>
              </div>
              <div className="sp-report-details cc-problem-evidence">
                <label htmlFor={`${reasonGroupId}-evidence`}>Screenshot <span>Optional · PNG, JPG, or WebP · up to 5 MB</span></label>
                <input
                  ref={fileRef}
                  id={`${reasonGroupId}-evidence`}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) => { chooseEvidence(event.target.files?.[0]); event.target.value = ''; }}
                  disabled={busy}
                />
                {evidence && <span className="cc-problem-file-name">Attached: {evidence.name} <button type="button" onClick={() => setEvidence(null)} disabled={busy}>Remove</button></span>}
              </div>
              {error && <p className="sp-report-error" role="alert">{error}</p>}
              <footer className="sp-report-footer">
                <button type="button" className="sp-report-cancel" onClick={close} disabled={busy}>Cancel</button>
                <button type="submit" className="sp-report-submit" disabled={busy || !category}>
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
