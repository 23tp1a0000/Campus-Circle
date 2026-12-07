import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthShell from '../../components/auth/AuthShell';
import AuthAlert from '../../components/auth/AuthAlert';
import AuthButton from '../../components/auth/AuthButton';
import PasswordInput from '../../components/auth/PasswordInput';
import PasswordRequirements from '../../components/auth/PasswordRequirements';
import RegistrationGuard from '../../components/auth/RegistrationGuard';
import { useRegistration } from '../../context/RegistrationContext';
import { completeRegistration } from '../../services/authService';
import { getErrorCode, getErrorMessage } from '../../utils/apiError';
import { isPasswordStrong } from '../../utils/validators';

function CreatePasswordInner() {
  const navigate = useNavigate();
  const registration = useRegistration();
  const { registrationToken, fullName, hallTicketNumber, collegeId, reset } = registration;

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [expired, setExpired] = useState(false);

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
      const result = await completeRegistration(registrationToken, {
        full_name: fullName,
        hall_ticket_number: hallTicketNumber,
        college_id: collegeId,
        password,
        confirm_password: confirmPassword,
      });
      reset();
      navigate('/registration-success', { state: { verificationStatus: result.verification_status } });
    } catch (err) {
      const code = getErrorCode(err);
      if (code === 'registration_session_invalid') {
        setExpired(true);
      } else if (code === 'account_exists') {
        setError('An account already exists for this mobile number. Please log in instead.');
      } else if (code === 'id_card_required') {
        navigate('/college-verification');
      } else {
        setError(getErrorMessage(err, "We couldn't create your account. Please try again."));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (expired) {
    return (
      <AuthShell step={5} title="Your session has expired">
        <AuthAlert type="error">
          Your registration session has expired. Please start again.
        </AuthAlert>
        <AuthButton type="button" onClick={() => { reset(); navigate('/signup'); }}>
          Start Over
        </AuthButton>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      step={5}
      title="Create your password"
      description="Create a secure password you'll use to log in to CampusCircle."
      onBack={() => navigate('/college-verification')}
    >
      <form onSubmit={handleSubmit} noValidate>
        <AuthAlert type="error">{error}</AuthAlert>
        <PasswordInput id="password" value={password} onChange={setPassword} autoFocus placeholder="Create a password" />
        <PasswordRequirements password={password} />
        <PasswordInput
          id="confirmPassword"
          label="Confirm Password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder="Re-enter your password"
        />
        <AuthButton variant="primary" loading={submitting} loadingText="Creating account…">
          Create Account
        </AuthButton>
      </form>
    </AuthShell>
  );
}

export default function CreatePassword() {
  return (
    <RegistrationGuard require="idCard">
      <CreatePasswordInner />
    </RegistrationGuard>
  );
}
