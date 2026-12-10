import { useState } from 'react';
import { Link } from 'react-router-dom';
import { createReport } from '../../services/reportService';
import Select from '../common/Select';
import { REPORT_REASONS } from '../marketplace/constants';
import { getErrorCode, getErrorMessage, getFieldErrors } from '../../utils/apiError';

export default function ReportForm({ listingId, userId, targetLabel, backTo, onSubmitted }) {
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [duplicate, setDuplicate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const v = {};
    if (!reason) v.reason = 'Choose a reason.';
    if (description.length > 1000) v.description = 'Details can be at most 1000 characters.';
    setErrors(v); setFormError('');
    if (Object.keys(v).length) return;
    setBusy(true);
    try {
      const report = await createReport({
        reason, description: description.trim() || null,
        ...(listingId ? { listing_id: listingId } : { reported_user_id: userId }),
      });
      setDone(true);
      onSubmitted?.(report);
    } catch (err) {
      if (getErrorCode(err) === 'already_reported') setDuplicate(true);
      else {
        const fe = getFieldErrors(err);
        setErrors(fe);
        if (!Object.keys(fe).length) setFormError(getErrorMessage(err));
      }
    } finally { setBusy(false); }
  };

  if (done || duplicate) {
    return (
      <div className="cc-ui-card mk-report-done" role="status">
        <div className={`mk-big-icon ${duplicate ? 'warn' : 'ok'}`} aria-hidden="true">{duplicate ? '!' : '✓'}</div>
        <h2>{duplicate ? 'Already reported' : 'Report submitted'}</h2>
        <p>{duplicate ? 'You’ve already reported this listing and our team is reviewing it.' : 'Thanks for helping keep CampusCircle safe. Our moderators will review your report and you’ll be notified of any update.'}</p>
        <div className="mk-row mk-center">
          <Link className="cc-ui-btn" to={backTo || '/marketplace'}>Back</Link>
        </div>
      </div>
    );
  }
  return (
    <form className="cc-ui-card mk-form" onSubmit={submit} noValidate aria-busy={busy}>
      <p className="mk-report-target">Reporting: <strong>{targetLabel}</strong></p>
      <div aria-live="assertive">{formError && <div className="cc-ui-alert error" role="alert">{formError}</div>}</div>
      <div className="cc-ui-field">
        <label htmlFor="rp-reason">Reason *</label>
        <Select
          id="rp-reason"
          triggerClassName="cc-ui-select"
          value={reason}
          options={[{ value: '', label: 'Select a reason' }, ...REPORT_REASONS.map((reportReason) => ({ value: reportReason.value, label: reportReason.label }))]}
          onChange={(event) => setReason(event.target.value)}
          disabled={busy}
          aria-invalid={errors.reason ? 'true' : undefined}
          aria-describedby={errors.reason ? 'rp-reason-err' : undefined}
        />
        {errors.reason && <span id="rp-reason-err" className="cc-ui-error" role="alert">{errors.reason}</span>}
      </div>
      <div className="cc-ui-field">
        <label htmlFor="rp-desc">Details (optional)</label>
        <textarea id="rp-desc" className="cc-ui-textarea" rows={5} value={description} maxLength={1000} onChange={(e) => setDescription(e.target.value)} disabled={busy} aria-invalid={errors.description ? 'true' : undefined} aria-describedby="rp-desc-hint" />
        <span id="rp-desc-hint" className="cc-ui-hint">{description.length}/1000 — what happened? Include anything that helps us review.</span>
        {errors.description && <span className="cc-ui-error" role="alert">{errors.description}</span>}
      </div>
      <div className="mk-row mk-form-actions">
        <Link className="cc-ui-btn ghost" to={backTo || '/marketplace'}>Cancel</Link>
        <button type="submit" className="cc-ui-btn" disabled={busy}>{busy ? 'Submitting…' : 'Submit report'}</button>
      </div>
    </form>
  );
}
