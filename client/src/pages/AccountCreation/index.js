import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthShell from '../../components/auth/AuthShell';
import AuthAlert from '../../components/auth/AuthAlert';
import AuthButton from '../../components/auth/AuthButton';
import CollegeSelect from '../../components/auth/CollegeSelect';
import RegistrationGuard from '../../components/auth/RegistrationGuard';
import TextField from '../../components/auth/TextField';
import { useApp } from '../../context/AppContext';
import { useRegistration } from '../../context/RegistrationContext';
import { getErrorMessage } from '../../utils/apiError';
import { isValidFullName, isValidHallTicket } from '../../utils/validators';

function AccountCreationInner() {
  const navigate = useNavigate();
  const { fullName: savedName, hallTicketNumber: savedTicket, collegeId: savedCollege, setStudentDetails } =
    useRegistration();
  const { colleges, collegesLoading, collegesError, loadColleges } = useApp();

  const [fullName, setFullName] = useState(savedName);
  const [hallTicketNumber, setHallTicketNumber] = useState(savedTicket);
  const [collegeId, setCollegeId] = useState(savedCollege);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  useEffect(() => {
    loadColleges().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!isValidFullName(fullName)) nextErrors.fullName = 'Please enter your full name.';
    if (!isValidHallTicket(hallTicketNumber)) {
      nextErrors.hallTicketNumber = 'Please enter a valid hall ticket number.';
    }
    if (!collegeId) nextErrors.collegeId = 'Please select a valid college.';
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) return;

    setStudentDetails({ fullName: fullName.trim(), hallTicketNumber: hallTicketNumber.trim(), collegeId });
    navigate('/college-verification');
  };

  return (
    <AuthShell
      step={3}
      title="Tell us about yourself"
      description="We'll use these details to create your student profile."
      onBack={() => navigate('/verify-otp')}
    >
      <form onSubmit={handleSubmit} noValidate>
        <AuthAlert type="error">{formError}</AuthAlert>
        <TextField
          id="fullName"
          label="Full Name"
          placeholder="Rahul Sharma"
          autoComplete="name"
          value={fullName}
          onChange={setFullName}
          error={errors.fullName}
          autoFocus
        />
        <TextField
          id="hallTicketNumber"
          label="Hall Ticket Number"
          placeholder="21A91A0501"
          autoComplete="off"
          maxLength={20}
          value={hallTicketNumber}
          onChange={setHallTicketNumber}
          error={errors.hallTicketNumber}
          hint="This is kept private and never shown on your public profile."
        />
        <CollegeSelect
          value={collegeId}
          onChange={setCollegeId}
          colleges={colleges}
          loading={collegesLoading}
          error={errors.collegeId || (collegesError ? getErrorMessage(collegesError, 'Could not load colleges.') : '')}
        />
        <AuthButton>Continue</AuthButton>
      </form>
    </AuthShell>
  );
}

export default function AccountCreation() {
  return (
    <RegistrationGuard require="token">
      <AccountCreationInner />
    </RegistrationGuard>
  );
}
