import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import '../../styles/public-theme.css';
import './landing.css';
import LandingSprite from './LandingSprite';
import PublicHeader from './PublicHeader';
import PublicFooter from './PublicFooter';
import { prefersReducedMotion, useScrollReveal } from './hooks';

// Wraps every public page (landing, info pages, auth) in the `.pub` scope that
// carries the light marketing theme, so nothing leaks into the dark app.
export default function PublicShell({ children, header = true, footer = true, className = '' }) {
  const rootRef = useRef(null);
  const location = useLocation();

  useScrollReveal(rootRef, [location.pathname]);

  // hash links (/#about) scroll to the section; other navigations start at top
  useEffect(() => {
    const id = decodeURIComponent(location.hash.replace(/^#/, ''));
    const target = id ? document.getElementById(id) : null;
    if (target) {
      target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    } else if (!id) {
      window.scrollTo(0, 0);
    }
  }, [location.pathname, location.hash, location.key]);

  return (
    <div className={`pub js${className ? ` ${className}` : ''}`} ref={rootRef}>
      <a className="skip" href="#main">Skip to content</a>
      <LandingSprite />
      {header && <PublicHeader />}
      {children}
      {footer && <PublicFooter />}
    </div>
  );
}
