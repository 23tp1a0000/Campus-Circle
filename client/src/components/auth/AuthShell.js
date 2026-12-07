import { Link, useNavigate } from 'react-router-dom';
import './auth.css';
import { ChevronLeftIcon, XIcon } from '../icons';
import { Icon, LogoMark } from '../landing/Icon';

export default function AuthShell({
  step,
  totalSteps = 5,
  stepLabel,
  title,
  description,
  onBack,
  closeTo = '/',
  children,
}) {
  const navigate = useNavigate();
  const showProgress = typeof step === 'number';

  return (
    <main className="auth-page cc-auth-page" id="main">
      <Link className="logo cc-auth-mobile-brand" to="/" aria-label="CampusCircle — home">
        <LogoMark />
        <span>CampusCircle</span>
      </Link>
      <div className="auth-card cc-auth-shell">
        <aside className="auth-side cc-auth-side" aria-hidden="true">
          <span className="logo">
            <LogoMark style={{ color: '#fff' }} />
            <span>CampusCircle</span>
          </span>
          <h2>Your campus already has what you need.</h2>
          <ul>
            <li><Icon name="check" />Free to join</li>
            <li><Icon name="check" />Verified student community</li>
            <li><Icon name="check" />Buy, sell, rent &amp; exchange</li>
          </ul>
        </aside>

        <div className="auth-main cc-auth-main">
          <div className="cc-auth-top">
            {showProgress ? (
              <>
                <div className="cc-auth-progress-track">
                  <div
                    className="cc-auth-progress-fill"
                    style={{ width: `${(step / totalSteps) * 100}%` }}
                  />
                </div>
                <span className="cc-auth-step-count">
                  Step {step} of {totalSteps}
                </span>
              </>
            ) : (
              <span />
            )}
            <button
              type="button"
              className="auth-x cc-auth-close"
              aria-label="Close and return to home"
              onClick={() => navigate(closeTo)}
            >
              <XIcon width={16} height={16} />
            </button>
          </div>

          {onBack && (
            <button type="button" className="cc-auth-back" onClick={onBack}>
              <ChevronLeftIcon width={15} height={15} /> Back
            </button>
          )}

          <div className="cc-auth-body">
            {stepLabel && <span className="cc-visually-hidden">{stepLabel}</span>}
            <h1 className="cc-auth-title">{title}</h1>
            {description && <p className="cc-auth-description">{description}</p>}
            {children}
          </div>
        </div>
      </div>
    </main>
  );
}
