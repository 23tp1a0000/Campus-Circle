import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AuthShell from '../../components/auth/AuthShell';
import AuthAlert from '../../components/auth/AuthAlert';
import AuthButton from '../../components/auth/AuthButton';
import PhoneInput from '../../components/auth/PhoneInput';
import { ArrowRightIcon } from '../../components/icons';
import { useRegistration } from '../../context/RegistrationContext';
import { sendRegistrationOtp } from '../../services/authService';
import { getErrorCode, getErrorMessage, getRetryAfterSeconds } from '../../utils/apiError';
import { isValidIndianMobile } from '../../utils/validators';

export default function Signup() {
  const navigate = useNavigate();
  const location = useLocation();
  const { phone: savedPhone, setPhone: savePhone, setResendAfter } = useRegistration();
  const [phone, setPhone] = useState(savedPhone || '');
  const [fieldError, setFieldError] = useState('');
  const [formError, setFormError] = useState(
    location.state?.expired ? 'Your registration session expired. Please start again.' : ''
  );
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!isValidIndianMobile(phone)) {
      setFieldError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setFieldError('');
    setSubmitting(true);
    try {
      const result = await sendRegistrationOtp(phone);
      savePhone(phone);
      setResendAfter(result.resend_after_seconds);
      navigate('/verify-otp');
    } catch (error) {
      if (getErrorCode(error) === 'otp_cooldown' || getErrorCode(error) === 'otp_hourly_limit') {
        const retry = getRetryAfterSeconds(error);
        setResendAfter(retry || 30);
        savePhone(phone);
        navigate('/verify-otp');
        return;
      }
      setFormError(getErrorMessage(error, 'Could not send the verification code. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      step={1}
      title="Let's get you started"
      description="Enter your mobile number to create your CampusCircle account."
    >
      <form onSubmit={handleSubmit} noValidate>
        <AuthAlert type="error">{formError}</AuthAlert>
        <PhoneInput value={phone} onChange={setPhone} error={fieldError} autoFocus />
        <AuthButton loading={submitting} loadingText="Sending OTP…" icon={ArrowRightIcon}>
          Send OTP
        </AuthButton>
      </form>
      <p className="cc-auth-footer-link">
        Already have an account? <button type="button" onClick={() => navigate('/login')}>Login</button>
      </p>
    </AuthShell>
  );
}
