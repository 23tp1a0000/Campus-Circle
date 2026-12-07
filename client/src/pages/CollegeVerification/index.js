import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthShell from '../../components/auth/AuthShell';
import AuthAlert from '../../components/auth/AuthAlert';
import AuthButton from '../../components/auth/AuthButton';
import FileUpload from '../../components/auth/FileUpload';
import RegistrationGuard from '../../components/auth/RegistrationGuard';
import { useRegistration } from '../../context/RegistrationContext';
import { removeCollegeId, uploadCollegeId } from '../../services/authService';
import { getErrorMessage } from '../../utils/apiError';
import { ID_CARD_ACCEPTED_TYPES, ID_CARD_MAX_BYTES } from '../../utils/validators';

const INVALID_FILE_MESSAGE = 'Please upload a PNG, JPG or JPEG image up to 5 MB.';

function CollegeVerificationInner() {
  const navigate = useNavigate();
  const { registrationToken, idCardUploaded, idCardPreview, setIdCard } = useRegistration();

  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');

  const handleSelect = async (picked, clientSideValid) => {
    setError('');
    setFormError('');
    if (!clientSideValid) {
      setFile(picked);
      setError(INVALID_FILE_MESSAGE);
      return;
    }
    if (picked.size > ID_CARD_MAX_BYTES || !ID_CARD_ACCEPTED_TYPES.includes(picked.type)) {
      setFile(picked);
      setError(INVALID_FILE_MESSAGE);
      return;
    }

    setFile(picked);
    setUploading(true);
    setUploadProgress(0);
    const previewUrl = URL.createObjectURL(picked);
    try {
      await uploadCollegeId(registrationToken, picked, (progressEvent) => {
        if (progressEvent.total) {
          setUploadProgress(Math.round((progressEvent.loaded / progressEvent.total) * 100));
        }
      });
      setIdCard(true, previewUrl);
    } catch (err) {
      URL.revokeObjectURL(previewUrl);
      setIdCard(false, null);
      setError(getErrorMessage(err, INVALID_FILE_MESSAGE));
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async () => {
    setError('');
    setFormError('');
    try {
      await removeCollegeId(registrationToken);
    } catch {
      // even if the server call fails, don't block the user from choosing a new file
    }
    setFile(null);
    setIdCard(false, null);
  };

  const handleContinue = () => {
    if (!idCardUploaded) {
      setFormError('Please upload your college ID to continue.');
      return;
    }
    navigate('/create-password');
  };

  return (
    <AuthShell
      step={4}
      title="Verify your student identity"
      description="Upload a clear photo of your college ID card to verify that you're a student."
      onBack={() => navigate('/account-setup')}
    >
      <AuthAlert type="error">{formError}</AuthAlert>
      <FileUpload
        file={file}
        previewUrl={idCardPreview}
        uploaded={idCardUploaded}
        uploading={uploading}
        uploadProgress={uploadProgress}
        onSelect={handleSelect}
        onRemove={handleRemove}
        error={error}
      />
      <AuthButton onClick={handleContinue} type="button" disabled={uploading}>
        Continue
      </AuthButton>
    </AuthShell>
  );
}

export default function CollegeVerification() {
  return (
    <RegistrationGuard require="token">
      <CollegeVerificationInner />
    </RegistrationGuard>
  );
}
