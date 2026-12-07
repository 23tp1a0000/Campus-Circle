import { Link } from 'react-router-dom';

export default function ProfileCompletionCard({ completion }) {
  const { percentage, is_complete: isComplete } = completion;
  const r = 28;
  const c = 2 * Math.PI * r;
  return (
    <section className="cc-ui-card cc-db-completion" aria-label="Profile completion">
      <div className="cc-db-ring">
        <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden="true">
          <defs>
            <linearGradient id="cc-ring-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#5b7cff" /><stop offset="1" stopColor="#b36bff" />
            </linearGradient>
          </defs>
          <circle cx="36" cy="36" r={r} fill="none" className="cc-db-ring-track" strokeWidth="6" />
          <circle cx="36" cy="36" r={r} fill="none" stroke="#19c9a1" strokeWidth="6" strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c - (percentage / 100) * c} transform="rotate(-90 36 36)" className="cc-db-ring-arc" />
        </svg>
        <span>{percentage}%</span>
      </div>
      <div>
        <strong>Profile Completion</strong>
        <p>{isComplete ? 'Your profile is complete. Nice work.' : 'Complete your profile to get better visibility and more trust.'}</p>
        {!isComplete && <Link to="/profile" className="cc-db-completion-link">Complete Profile <span aria-hidden="true">→</span></Link>}
      </div>
    </section>
  );
}
