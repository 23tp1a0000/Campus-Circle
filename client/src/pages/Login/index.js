import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AuthShell from '../../components/auth/AuthShell';
import AuthAlert from '../../components/auth/AuthAlert';
import AuthButton from '../../components/auth/AuthButton';
import PhoneInput from '../../components/auth/PhoneInput';
import PasswordInput from '../../components/auth/PasswordInput';
import { ArrowRightIcon } from '../../components/icons';
import { useAuth } from '../../context/AuthContext';
import { login as loginRequest } from '../../services/authService';
import { getErrorCode, getErrorMessage, getRetryAfterSeconds } from '../../utils/apiError';
import { formatSeconds } from '../../utils/formatters';
import { isValidIndianMobile } from '../../utils/validators';

// Signed-in visitors should land on the dashboard after login.
const APP_HOME = '/dashboard';

function safeNextPath(next) {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('://')) return null;
  return next;
}

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, refreshCurrentUser } = useAuth();

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const sessionExpired = searchParams.get('sessionExpired') === '1';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const nextErrors = {};
    if (!isValidIndianMobile(phone)) nextErrors.phone = 'Please enter a valid mobile number.';
    if (!password) nextErrors.password = 'Please enter your password.';
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const result = await loginRequest(`+91${phone}`, password);
      login(result.access_token);
      await refreshCurrentUser();
      const next = safeNextPath(searchParams.get('next'));
      navigate(next || APP_HOME, { replace: true });
    } catch (error) {
      const code = getErrorCode(error);
      if (code === 'login_throttled') {
        const retry = getRetryAfterSeconds(error);
        const message = getErrorMessage(error, 'Too many failed login attempts. Please try again shortly.');
        setFormError(retry ? `${message.replace(/\.$/, '')} (try again in ${formatSeconds(retry)}).` : message);
      } else {
        setFormError(getErrorMessage(error, 'Incorrect mobile number or password.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Welcome back!" description="Log in to continue to your CampusCircle marketplace.">
      <form onSubmit={handleSubmit} noValidate>
        {sessionExpired && (
          <AuthAlert type="info">Your session has expired. Please log in again.</AuthAlert>
        )}
        <AuthAlert type="error">{formError}</AuthAlert>
        <PhoneInput value={phone} onChange={setPhone} error={fieldErrors.phone} autoFocus />
        <div className="cc-field-row-label">
          <span className="cc-field-label" style={{ marginBottom: 0 }}>Password</span>
          <button type="button" className="cc-field-link" onClick={() => navigate('/forgot-password')}>
            Forgot Password?
          </button>
        </div>
        <PasswordInput
          id="password"
          value={password}
          onChange={setPassword}
          error={fieldErrors.password}
          autoComplete="current-password"
          placeholder="Enter your password"
          hideLabel
        />
        <AuthButton loading={submitting} loadingText="Logging in…" icon={ArrowRightIcon}>
          Login
        </AuthButton>
      </form>
      <p className="cc-auth-footer-link">
        Don&apos;t have an account? <button type="button" onClick={() => navigate('/signup')}>Create Account</button>
      </p>
    </AuthShell>
  );
}
