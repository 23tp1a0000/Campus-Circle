import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthShell from '../../components/auth/AuthShell';
import AuthAlert from '../../components/auth/AuthAlert';
import AuthButton from '../../components/auth/AuthButton';
import OTPInput from '../../components/auth/OTPInput';
import RegistrationGuard from '../../components/auth/RegistrationGuard';
import { useRegistration } from '../../context/RegistrationContext';
import { sendRegistrationOtp, verifyRegistrationOtp } from '../../services/authService';
import { getErrorCode, getErrorMessage } from '../../utils/apiError';
import { formatSeconds } from '../../utils/formatters';
import { OTP_LENGTH } from '../../utils/validators';

function OTPVerificationInner() {
  const navigate = useNavigate();
  const { phone, resendAfterSeconds, setResendAfter, setVerified } = useRegistration();
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(resendAfterSeconds);

  useEffect(() => {
    setSecondsLeft(resendAfterSeconds);
  }, [resendAfterSeconds]);

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const timer = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    if (otp.length !== OTP_LENGTH) {
      setError('Please enter the 6-digit code.');
      return;
    }
    setVerifying(true);
    try {
      const result = await verifyRegistrationOtp(phone, otp);
      setVerified(phone, result.registration_token, result.expires_in);
      navigate('/account-setup');
    } catch (err) {
      const code = getErrorCode(err);
      if (code === 'account_exists') {
        setError('An account already exists for this mobile number.');
      } else {
        setError(getErrorMessage(err, 'The OTP you entered is incorrect. Please try again.'));
      }
      setOtp('');
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setInfo('');
    setResending(true);
    try {
      const result = await sendRegistrationOtp(phone);
      setResendAfter(result.resend_after_seconds);
      setOtp('');
      setInfo('A new verification code has been sent.');
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't resend the code. Please try again shortly."));
    } finally {
      setResending(false);
    }
  };

  const formattedPhone = phone ? `+91 ${phone.slice(-10, -5)} ${phone.slice(-5)}` : '';

  return (
    <AuthShell
      step={2}
      title="Verify your mobile number"
      description={`We've sent a verification code to ${formattedPhone}`}
      onBack={() => navigate('/signup')}
    >
      <form onSubmit={handleVerify} noValidate>
        <AuthAlert type="error">{error}</AuthAlert>
        <AuthAlert type="success">{info}</AuthAlert>
        <OTPInput value={otp} onChange={setOtp} error={error} disabled={verifying} />
        <div className="cc-otp-meta">
          {secondsLeft > 0 ? (
            <span>Resend available in {formatSeconds(secondsLeft)}</span>
          ) : (
            <button type="button" className="cc-field-link" onClick={handleResend} disabled={resending}>
              {resending ? 'Sending…' : 'Resend OTP'}
            </button>
          )}
          <span />
        </div>
        <div style={{ marginTop: 22 }}>
          <AuthButton loading={verifying} loadingText="Verifying…" disabled={otp.length !== OTP_LENGTH}>
            Verify & Continue
          </AuthButton>
        </div>
      </form>
    </AuthShell>
  );
}

export default function OTPVerification() {
  return (
    <RegistrationGuard require="phone">
      <OTPVerificationInner />
    </RegistrationGuard>
  );
}
