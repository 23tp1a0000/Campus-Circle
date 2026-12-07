import { useLocation, useNavigate } from 'react-router-dom';
import AuthShell from '../../components/auth/AuthShell';
import AuthButton from '../../components/auth/AuthButton';
import { CheckIcon } from '../../components/icons';

export default function RegistrationSuccess() {
  const navigate = useNavigate();
  const location = useLocation();
  const status = location.state?.verificationStatus || 'PENDING';

  return (
    <AuthShell title="">
      <div className="cc-success-screen">
        <div className="cc-success-icon">
          <CheckIcon width={30} height={30} />
        </div>
        <h1 className="cc-success-title">You&apos;re all set!</h1>
        <p className="cc-success-copy">
          Your CampusCircle account has been created successfully. Welcome to your campus
          marketplace community!
        </p>
        {status === 'PENDING' && (
          <span className="cc-success-status">Student verification is under review</span>
        )}
        <AuthButton variant="success" onClick={() => navigate('/login')} type="button">
          Continue to Login
        </AuthButton>
      </div>
    </AuthShell>
  );
}
