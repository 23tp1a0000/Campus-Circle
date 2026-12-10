import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftIcon } from '../icons';
import './smartBackButton.css';

/** Navigate back inside the app when Router recorded a previous entry,
 * otherwise replace the direct-entry page with its sensible parent route. */
export default function SmartBackButton({
  fallback = '/marketplace',
  label = 'Back',
  ariaLabel,
  className = '',
  title,
}) {
  const navigate = useNavigate();
  const goBack = useCallback(() => {
    const index = window.history.state?.idx;
    if (Number.isInteger(index) && index > 0) {
      navigate(-1);
      return;
    }
    const destination = typeof fallback === 'function' ? fallback() : fallback;
    if (destination) navigate(destination, { replace: true });
  }, [fallback, navigate]);

  return (
    <button
      type="button"
      className={`cc-smart-back ${className}`.trim()}
      onClick={goBack}
      aria-label={ariaLabel || (label ? `Back: ${label}` : 'Go back')}
      title={title || ariaLabel || (label ? `Back: ${label}` : 'Go back')}
    >
      <ArrowLeftIcon width={16} height={16} aria-hidden="true" />
      {label && <span>{label}</span>}
    </button>
  );
}
