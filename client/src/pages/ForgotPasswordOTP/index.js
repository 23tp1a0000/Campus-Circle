import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import AuthShell from '../../components/auth/AuthShell';
import AuthAlert from '../../components/auth/AuthAlert';
import AuthButton from '../../components/auth/AuthButton';
import OTPInput from '../../components/auth/OTPInput';
import { usePasswordReset } from '../../context/PasswordResetContext';
import { sendPasswordResetOtp, verifyPasswordResetOtp } from '../../services/authService';
import { getErrorMessage } from '../../utils/apiError';
import { OTP_LENGTH } from '../../utils/validators';

function ForgotPasswordOTPInner() {
  const navigate = useNavigate();
  const { phone, setVerified } = usePasswordReset();
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  const formattedPhone = phone ? `+91 ${phone.slice(-10, -5)} ${phone.slice(-5)}` : '';

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    if (otp.length !== OTP_LENGTH) {
      setError('Please enter the 6-digit code.');
      return;
    }
    setVerifying(true);
    try {
      const result = await verifyPasswordResetOtp(phone, otp);
      setVerified(phone, result.reset_token, result.expires_in);
      navigate('/forgot-password/new-password');
    } catch (err) {
      setError(getErrorMessage(err, 'The OTP is incorrect or has expired. Please try again or request a new one.'));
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
      await sendPasswordResetOtp(phone);
      setOtp('');
      setInfo('If an account is associated with this number, a new code has been sent.');
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't resend the code. Please try again shortly."));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      title="Enter verification code"
      description={`We've sent a verification code to ${formattedPhone}`}
      onBack={() => navigate('/forgot-password')}
    >
      <form onSubmit={handleVerify} noValidate>
        <AuthAlert type="error">{error}</AuthAlert>
        <AuthAlert type="success">{info}</AuthAlert>
        <OTPInput value={otp} onChange={setOtp} error={error} disabled={verifying} />
        <div className="cc-otp-meta">
          <button type="button" className="cc-field-link" onClick={handleResend} disabled={resending}>
            {resending ? 'Sending…' : 'Resend OTP'}
          </button>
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

export default function ForgotPasswordOTP() {
  const { phone } = usePasswordReset();
  if (!phone) return <Navigate to="/forgot-password" replace />;
  return <ForgotPasswordOTPInner />;
}
