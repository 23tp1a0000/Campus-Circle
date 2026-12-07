import { Link } from 'react-router-dom';
import { ShieldCheckIcon, CheckCircleIcon, ClockIcon, AlertTriangleIcon } from '../icons';

const COPY = {
  VERIFIED: { cls: 'ok', Icon: CheckCircleIcon, title: 'College ID verified', body: 'Your listings show the Verified Student badge.', cta: 'View details' },
  PENDING: { cls: 'warn', Icon: ClockIcon, title: 'Verification pending', body: 'Your submission is awaiting review. This usually takes 1–2 days.', cta: 'View status' },
  REJECTED: { cls: 'bad', Icon: AlertTriangleIcon, title: 'Verification not approved', body: 'We could not verify your ID. Resubmit clear photos of both sides.', cta: 'Resubmit ID' },
};

export default function ProfileVerificationSection({ profile }) {
  const c = COPY[profile.verification_status] || { cls: 'bad', Icon: ShieldCheckIcon, title: 'Not yet verified', body: 'Verify your student ID to unlock the Verified Student badge.', cta: 'Verify now' };
  const Icon = c.Icon;
  return (
    <section className={`cc-ui-card cc-pf-verify ${c.cls}`} aria-label="Verification status">
      <span className="cc-pf-verify-icon" aria-hidden="true"><Icon width={24} height={24} /></span>
      <div>
        <h2>{c.title}</h2>
        <p>{c.body}</p>
      </div>
      <Link to="/profile/verification" className="cc-ui-btn sm ghost">{c.cta}</Link>
    </section>
  );
}
