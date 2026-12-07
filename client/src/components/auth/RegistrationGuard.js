import { Navigate } from 'react-router-dom';
import { useRegistration } from '../../context/RegistrationContext';

// Wraps a registration step that requires a specific amount of prior progress.
// `require` — 'phone' | 'token' | 'idCard' — redirects back to the right
// earlier step instead of letting the page crash on missing state.
export default function RegistrationGuard({ require, children }) {
  const registration = useRegistration();

  if (require === 'phone' && !registration.phone) {
    return <Navigate to="/signup" replace />;
  }
  if (require === 'token' && !registration.hasValidToken) {
    return <Navigate to="/signup" replace state={{ expired: true }} />;
  }
  if (require === 'idCard' && (!registration.hasValidToken || !registration.idCardUploaded)) {
    return (
      <Navigate
        to={registration.hasValidToken ? '/college-verification' : '/signup'}
        replace
        state={!registration.hasValidToken ? { expired: true } : undefined}
      />
    );
  }
  return children;
}
