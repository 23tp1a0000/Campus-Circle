import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthShell from '../../components/auth/AuthShell';
import AuthAlert from '../../components/auth/AuthAlert';
import AuthButton from '../../components/auth/AuthButton';
import PhoneInput from '../../components/auth/PhoneInput';
import { usePasswordReset } from '../../context/PasswordResetContext';
import { sendPasswordResetOtp } from '../../services/authService';
import { getErrorMessage } from '../../utils/apiError';
import { isValidIndianMobile } from '../../utils/validators';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const { setPhone: savePhone } = usePasswordReset();
  const [phone, setPhone] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!isValidIndianMobile(phone)) {
      setFieldError('Please enter a valid mobile number.');
      return;
    }
    setFieldError('');
    setSubmitting(true);
    try {
      await sendPasswordResetOtp(phone);
      savePhone(phone);
      navigate('/forgot-password/verify-otp');
    } catch (error) {
      setFormError(getErrorMessage(error, 'Could not send the verification code. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      description="Enter the mobile number linked to your CampusCircle account and we'll send you a verification code."
      onBack={() => navigate('/login')}
    >
      <form onSubmit={handleSubmit} noValidate>
        <AuthAlert type="error">{formError}</AuthAlert>
        <PhoneInput value={phone} onChange={setPhone} error={fieldError} autoFocus />
        <AuthButton loading={submitting} loadingText="Sending OTP…">
          Send OTP
        </AuthButton>
      </form>
      <p className="cc-auth-footer-link">
        Remembered your password? <button type="button" onClick={() => navigate('/login')}>Login</button>
      </p>
    </AuthShell>
  );
}
