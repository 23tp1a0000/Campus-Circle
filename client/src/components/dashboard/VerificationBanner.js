import { Link } from 'react-router-dom';
import { ShieldCheckIcon, ClockIcon, AlertTriangleIcon, CheckCircleIcon } from '../icons';

const COPY = {
  VERIFIED: { cls: 'ok', Icon: CheckCircleIcon, title: 'You are a verified student', body: 'Your listings show the Verified badge, which builds buyer trust.', cta: null },
  PENDING: { cls: 'warn', Icon: ClockIcon, title: 'Verification under review', body: 'Our campus team is reviewing your ID. This usually takes 1–2 days.', cta: 'View status' },
  REJECTED: { cls: 'bad', Icon: AlertTriangleIcon, title: 'Verification not approved', body: 'Resubmit clear photos of both sides of your college ID.', cta: 'Resubmit ID' },
  DEFAULT: { cls: 'warn', Icon: ShieldCheckIcon, title: 'Verify your student ID', body: 'Unlock the Verified badge and sell with more trust.', cta: 'Verify now' },
};

export default function VerificationBanner({ status, isVerified }) {
  const key = isVerified ? 'VERIFIED' : COPY[status] ? status : 'DEFAULT';
  if (key === 'VERIFIED') return null; // nothing to nag about
  const { cls, Icon, title, body, cta } = COPY[key];
  return (
    <section className={`cc-db-banner ${cls}`} role="status">
      <span className="cc-db-banner-icon" aria-hidden="true"><Icon width={22} height={22} /></span>
      <div><strong>{title}</strong><p>{body}</p></div>
      {cta && <Link to="/profile/verification" className="cc-ui-btn sm ghost">{cta}</Link>}
    </section>
  );
}
