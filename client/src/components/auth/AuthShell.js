import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './auth.css';
import { ChevronLeftIcon, XIcon } from '../icons';
import { Icon, LogoMark } from '../landing/Icon';

/* Each step gets its own photograph and its own promise, so the panel changes
   as the student moves through registration instead of repeating one image. */
const VISUALS = {
  1: {
    img: '/landing/auth-portrait.jpg',
    alt: 'Two students on campus steps looking at a listing on a phone together',
    kicker: 'Step 1 — your number',
    headline: 'Your campus already has what you need.',
    points: ['Free to join', 'Verified student community', 'Buy, sell, rent & exchange'],
  },
  2: {
    img: '/landing/auth-portrait-otp.jpg',
    alt: 'A student confirming a verification code on their phone',
    kicker: 'Step 2 — verification',
    headline: 'One code. A campus you can trust.',
    points: ['Every account tied to a college ID', 'No strangers off campus', 'Codes expire in 5 minutes'],
  },
  default: {
    img: '/landing/film-library.jpg',
    alt: 'Students studying together in a university library',
    kicker: 'CampusCircle',
    headline: 'Built for students, powered by community.',
    points: ['Free to join', 'Verified student community', 'Buy, sell, rent & exchange'],
  },
};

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
  const visual = VISUALS[step] || VISUALS.default;
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <main className="auth-page cc-auth-page" id="main">
      {/* ambient backing so the glass has something real to refract */}
      <div className="cc-auth-ambient" aria-hidden="true">
        <img src="/landing/film-quad.jpg" alt="" />
        <div className="cc-auth-ambient-tint" />
        <div className="cc-auth-orb cc-auth-orb-a" />
        <div className="cc-auth-orb cc-auth-orb-b" />
        <div className="cc-auth-orb cc-auth-orb-c" />
      </div>

      <Link className="logo cc-auth-mobile-brand" to="/" aria-label="CampusCircle — home">
        <LogoMark />
        <span>CampusCircle</span>
      </Link>

      <div className={`auth-card cc-auth-shell${mounted ? ' is-mounted' : ''}`}>
        <aside className="auth-side cc-auth-side" aria-hidden="true">
          <div className="cc-auth-side-media" key={visual.img}>
            <img src={visual.img} alt="" />
          </div>
          <div className="cc-auth-side-veil" />

          <span className="logo cc-auth-side-logo">
            <LogoMark style={{ color: '#fff' }} />
            <span>CampusCircle</span>
          </span>

          <div className="cc-auth-side-copy">
            <span className="cc-auth-kicker">{visual.kicker}</span>
            <h2>{visual.headline}</h2>
            <ul>
              {visual.points.map((p, i) => (
                <li key={p} style={{ '--i': i }}>
                  <Icon name="check" />
                  {p}
                </li>
              ))}
            </ul>
          </div>

          <div className="cc-auth-side-ticks" aria-hidden="true">
            <i className="on" />
            <i className={step >= 2 ? 'on' : ''} />
            <i className={step >= 3 ? 'on' : ''} />
            <i className={step >= 4 ? 'on' : ''} />
            <i className={step >= 5 ? 'on' : ''} />
          </div>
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
