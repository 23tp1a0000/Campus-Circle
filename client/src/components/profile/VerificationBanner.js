import { createPortal } from 'react-dom';
import { useRef } from 'react';
import { CheckCircleIcon, ClockIcon, AlertTriangleIcon, ShieldCheckIcon, XIcon, IdCardIcon, LockIcon } from '../icons';
import useDialogFocus from '../common/useDialogFocus';
import { VERIFICATION_META } from './ProfileHero';

const BANNER = {
  VERIFIED: {
    cls: 'ok',
    Icon: CheckCircleIcon,
    title: 'College ID verified',
    body: 'Your listings display the Verified Student badge to campus buyers.',
  },
  PENDING: {
    cls: 'warn',
    Icon: ClockIcon,
    title: 'Verification pending',
    body: 'Your college ID is with the campus team. This usually takes 1–2 days.',
  },
  REJECTED: {
    cls: 'bad',
    Icon: AlertTriangleIcon,
    title: 'Verification not approved',
    body: 'We could not read your ID. Upload clear photos of both sides to try again.',
  },
  UNVERIFIED: {
    cls: 'muted',
    Icon: ShieldCheckIcon,
    title: 'Not verified yet',
    body: 'Verify your college ID so buyers know you are a real student on campus.',
  },
};

const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

/** Slim single-row verification banner with a detail modal behind it. */
export default function VerificationBanner({ profile, open, onOpenChange }) {
  const c = BANNER[profile.verification_status] || BANNER.UNVERIFIED;
  const BadgeIcon = c.Icon;

  return (
    <>
      <section className={`cc-pg-verifybar ${c.cls}`} aria-label="Verification status">
        <span className="cc-pg-verifybar-icon" aria-hidden="true"><BadgeIcon width={19} height={19} /></span>
        <div className="cc-pg-verifybar-text">
          <strong>{c.title}</strong>
          <span>{c.body}</span>
        </div>
        <button type="button" className="cc-ui-btn ghost sm" onClick={() => onOpenChange(true)}>
          View verification
        </button>
      </section>
      <VerificationModal profile={profile} open={open} onClose={() => onOpenChange(false)} />
    </>
  );
}

/** Read-only summary of what the college team actually verified. */
export function VerificationModal({ profile, open, onClose }) {
  const panelRef = useRef(null);
  useDialogFocus(open, panelRef, onClose, '[data-autofocus]');
  if (!open) return null;

  const meta = VERIFICATION_META[profile.verification_status] || VERIFICATION_META.UNVERIFIED;
  const BadgeIcon = meta.Icon;
  const rows = [
    { label: 'College email', value: profile.email || '—', Icon: LockIcon, locked: true, hint: 'Verified via campus SSO' },
    { label: 'Institution', value: profile.college?.name || 'Not linked', Icon: IdCardIcon },
    { label: 'Department', value: profile.department?.name || '—', Icon: IdCardIcon },
    { label: 'Verified on', value: fmtDate(profile.created_at), Icon: CheckCircleIcon },
  ];

  return createPortal(
    <div
      className="cc-pg-modal-scrim"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        ref={panelRef}
        className="cc-pg-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cc-verify-title"
        tabIndex={-1}
      >
        <div className="cc-pg-modal-head">
          <span className={`cc-pg-modal-icon ${meta.cls}`} aria-hidden="true"><BadgeIcon width={22} height={22} /></span>
          <div>
            <h2 id="cc-verify-title">{meta.label}</h2>
            <p>{profile.college?.short_name || 'Campus'} · student identity</p>
          </div>
          <button type="button" className="cc-pg-iconbtn" onClick={onClose} aria-label="Close verification details">
            <XIcon width={16} height={16} aria-hidden="true" />
          </button>
        </div>

        <dl className="cc-pg-modal-rows">
          {rows.map(({ label, value, Icon, locked, hint }) => (
            <div key={label} className="cc-pg-modal-row">
              <dt><Icon width={14} height={14} aria-hidden="true" /> {label}</dt>
              <dd>
                {value}
                {locked && <span className="cc-pg-lockhint" title={hint}><LockIcon width={11} height={11} aria-hidden="true" /> {hint}</span>}
              </dd>
            </div>
          ))}
        </dl>

        <p className="cc-pg-modal-note">
          Your college ID images are stored privately and are never shown to buyers. Only the
          badge and the details above are public.
        </p>

        <div className="cc-pg-modal-actions">
          <a href="/profile/verification" className="cc-ui-btn ghost" data-autofocus>Manage ID documents</a>
          <button type="button" className="cc-ui-btn" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
