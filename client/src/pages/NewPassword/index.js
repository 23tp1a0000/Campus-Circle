import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import AuthShell from '../../components/auth/AuthShell';
import AuthAlert from '../../components/auth/AuthAlert';
import AuthButton from '../../components/auth/AuthButton';
import PasswordInput from '../../components/auth/PasswordInput';
import PasswordRequirements from '../../components/auth/PasswordRequirements';
import { CheckIcon } from '../../components/icons';
import { usePasswordReset } from '../../context/PasswordResetContext';
import { resetPassword } from '../../services/authService';
import { getErrorCode, getErrorMessage } from '../../utils/apiError';
import { isPasswordStrong } from '../../utils/validators';

function NewPasswordInner() {
  const navigate = useNavigate();
  const { resetToken, reset } = usePasswordReset();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [expired, setExpired] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isPasswordStrong(password)) {
      setError('Password does not meet the required security rules.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await resetPassword(resetToken, password, confirmPassword);
      setDone(true);
    } catch (err) {
      if (getErrorCode(err) === 'reset_session_invalid') {
        setExpired(true);
      } else {
        setError(getErrorMessage(err, "We couldn't update your password. Please try again."));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (expired) {
    return (
      <AuthShell title="This link has expired">
        <AuthAlert type="error">This password reset link has expired. Please start again.</AuthAlert>
        <AuthButton type="button" onClick={() => { reset(); navigate('/forgot-password'); }}>
          Start Over
        </AuthButton>
      </AuthShell>
    );
  }

  if (done) {
    return (
      <AuthShell title="">
        <div className="cc-success-screen">
          <div className="cc-success-icon">
            <CheckIcon width={30} height={30} />
          </div>
          <h1 className="cc-success-title">Password Updated</h1>
          <p className="cc-success-copy">
            Your password has been changed successfully. Please log in with your new password.
          </p>
          <AuthButton
            variant="success"
            type="button"
            onClick={() => { reset(); navigate('/login'); }}
          >
            Return to Login
          </AuthButton>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Create a new password" description="Choose a new password for your CampusCircle account.">
      <form onSubmit={handleSubmit} noValidate>
        <AuthAlert type="error">{error}</AuthAlert>
        <PasswordInput id="password" value={password} onChange={setPassword} autoFocus placeholder="Create a new password" />
        <PasswordRequirements password={password} />
        <PasswordInput
          id="confirmPassword"
          label="Confirm Password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder="Re-enter your new password"
        />
        <AuthButton loading={submitting} loadingText="Updating password…">
          Update Password
        </AuthButton>
      </form>
    </AuthShell>
  );
}

export default function NewPassword() {
  const { hasValidToken } = usePasswordReset();
  if (!hasValidToken) return <Navigate to="/forgot-password" replace />;
  return <NewPasswordInner />;
}
