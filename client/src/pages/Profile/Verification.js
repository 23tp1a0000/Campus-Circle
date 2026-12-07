import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ClockIcon,
  ShieldCheckIcon,
  UploadCloudIcon,
} from '../../components/icons';
import { getCurrentUser } from '../../services/userService';
import {
  fetchMyCollegeIdObjectUrl,
  submitMyCollegeId,
} from '../../services/profileService';
import { getErrorMessage } from '../../utils/apiError';
import { isAcceptedIdCardFile } from '../../utils/validators';
import '../../components/profile/profile.css';

const STATUS_META = {
  VERIFIED: {
    className: 'verified',
    Icon: CheckCircleIcon,
    title: 'College ID verified',
    message: 'Your student profile is verified. Your listings can show the Verified Student badge.',
  },
  PENDING: {
    className: 'pending',
    Icon: ClockIcon,
    title: 'Verification pending',
    message: 'Your submission is awaiting review by the campus team. You can submit updated ID photos below.',
  },
  REJECTED: {
    className: 'rejected',
    Icon: AlertTriangleIcon,
    title: 'Verification not approved',
    message: 'Review your ID photos and submit clear images of both sides for another review.',
  },
};

const FILE_ERROR = 'Choose a PNG, JPG, or JPEG image up to 5 MB.';

function loadIdSide(side) {
  return fetchMyCollegeIdObjectUrl(side).catch((error) => {
    if (error?.response?.status === 404) return null;
    throw error;
  });
}

export default function ProfileVerification() {
  const navigate = useNavigate();
  const objectUrlsRef = useRef(new Set());
  const selectedUrlsRef = useRef({ front: null, back: null });
  const [profile, setProfile] = useState(null);
  const [savedPhotos, setSavedPhotos] = useState({ front: null, back: null });
  const [selectedPhotos, setSelectedPhotos] = useState({ front: null, back: null });
  const [files, setFiles] = useState({ front: null, back: null });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [fileErrors, setFileErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getCurrentUser(), loadIdSide('front'), loadIdSide('back')])
      .then(([currentProfile, frontUrl, backUrl]) => {
        const urls = [frontUrl, backUrl].filter(Boolean);
        if (cancelled) {
          urls.forEach((url) => URL.revokeObjectURL(url));
          return;
        }
        urls.forEach((url) => objectUrlsRef.current.add(url));
        setProfile(currentProfile);
        setSavedPhotos({ front: frontUrl, back: backUrl });
      })
      .catch((error) => {
        if (!cancelled) setLoadError(getErrorMessage(error, 'Unable to load verification details.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(
    () => () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    },
    []
  );

  const handleFileChange = (side, event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!isAcceptedIdCardFile(file)) {
      setFileErrors((current) => ({ ...current, [side]: FILE_ERROR }));
      return;
    }

    const previousUrl = selectedUrlsRef.current[side];
    if (previousUrl) {
      URL.revokeObjectURL(previousUrl);
      objectUrlsRef.current.delete(previousUrl);
    }
    const previewUrl = URL.createObjectURL(file);
    objectUrlsRef.current.add(previewUrl);
    selectedUrlsRef.current[side] = previewUrl;
    setFiles((current) => ({ ...current, [side]: file }));
    setSelectedPhotos((current) => ({ ...current, [side]: previewUrl }));
    setFileErrors((current) => ({ ...current, [side]: '' }));
    setSubmitError('');
    setSuccess('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!files.front || !files.back) {
      setSubmitError('Select both the front and back of your college ID before submitting.');
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    setSuccess('');
    try {
      const updatedProfile = await submitMyCollegeId(files.front, files.back);
      setProfile(updatedProfile);
      setFiles({ front: null, back: null });
      setSuccess('Your ID has been submitted. Verification will update after the campus team reviews it.');
    } catch (error) {
      setSubmitError(getErrorMessage(error, 'Your ID could not be submitted. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <section className="cc-page cc-page-profile">
        <div className="cc-profile-page cc-verification-page" aria-live="polite">
          <div className="cc-profile-section">Loading your verification details...</div>
        </div>
      </section>
    );
  }

  if (loadError || !profile) {
    return (
      <section className="cc-page cc-page-profile">
        <div className="cc-profile-page cc-verification-page">
          <p className="cc-field-error" role="alert">{loadError || 'Unable to load your profile.'}</p>
          <button type="button" className="cc-dash-btn-ghost" onClick={() => navigate('/profile')}>
            Back to profile
          </button>
        </div>
      </section>
    );
  }

  const status = STATUS_META[profile.verification_status] || {
    className: 'not_verified',
    Icon: ShieldCheckIcon,
    title: 'Not yet verified',
    message: 'Submit clear photos of your college ID to request student verification.',
  };
  const StatusIcon = status.Icon;
  const departmentLine = [
    profile.department?.name,
    profile.year_of_study ? `Year ${profile.year_of_study}` : null,
  ].filter(Boolean).join(' / ') || 'Not provided';

  return (
    <section className="cc-page cc-page-profile">
      <div className="cc-profile-page cc-verification-page">
        <button type="button" className="cc-verification-back" onClick={() => navigate('/profile')}>
          <ChevronLeftIcon width={18} height={18} aria-hidden="true" />
          Profile
        </button>

        <header className="cc-verification-heading">
          <p className="cc-page-kicker"><ShieldCheckIcon width={15} height={15} /> Campus identity &amp; trust</p>
          <h1>Student College ID Verification</h1>
          <p>Verify your student identity to build trust with buyers and sellers on campus.</p>
        </header>

        <section className={`cc-verification-status ${status.className}`} aria-live="polite">
          <span className="cc-verification-status-icon" aria-hidden="true">
            <StatusIcon width={23} height={23} />
          </span>
          <div>
            <div className="cc-verification-status-title">
              <h2>{status.title}</h2>
              <span className={`cc-verify-badge ${status.className}`}>{profile.verification_status || 'NOT SUBMITTED'}</span>
            </div>
            <p>{status.message}</p>
          </div>
        </section>

        <section className="cc-profile-section cc-verification-credentials">
          <h2>Campus student credentials</h2>
          <div className="cc-credentials-grid">
            <div className="cc-credential-tile">
              <span>Student name</span>
              <strong>{profile.full_name}</strong>
            </div>
            <div className="cc-credential-tile">
              <span>Hall ticket / roll no.</span>
              <strong>{profile.hall_ticket_number || 'Not on file'}</strong>
            </div>
            <div className="cc-credential-tile">
              <span>College / institute</span>
              <strong>{profile.college?.name || 'Not linked'}</strong>
            </div>
            <div className="cc-credential-tile">
              <span>Department &amp; year</span>
              <strong>{departmentLine}</strong>
            </div>
          </div>
        </section>

        <form className="cc-profile-section cc-verification-photos" onSubmit={handleSubmit}>
          <div className="cc-profile-section-head">
            <div>
              <h2>College ID photos</h2>
              <p>Upload clear images of both sides. Only you and authorized campus reviewers can view them.</p>
            </div>
          </div>

          <div className="cc-verification-photo-grid">
            {['front', 'back'].map((side) => {
              const imageUrl = selectedPhotos[side] || savedPhotos[side];
              const title = side === 'front' ? 'ID card (front)' : 'ID card (back)';
              return (
                <div className="cc-id-upload-field" key={side}>
                  <label className="cc-id-upload-label" htmlFor={`college-id-${side}`}>{title}</label>
                  <label className="cc-id-upload-card" htmlFor={`college-id-${side}`}>
                    {imageUrl ? (
                      <img src={imageUrl} alt={`${title} preview`} />
                    ) : (
                      <span className="cc-id-upload-empty">
                        <UploadCloudIcon width={25} height={25} aria-hidden="true" />
                        Select image
                      </span>
                    )}
                    <input
                      id={`college-id-${side}`}
                      className="cc-id-upload-input"
                      type="file"
                      accept="image/png,image/jpeg,.jpg,.jpeg"
                      onChange={(event) => handleFileChange(side, event)}
                      aria-describedby={fileErrors[side] ? `college-id-${side}-error` : undefined}
                    />
                  </label>
                  {fileErrors[side] && (
                    <p className="cc-field-error" id={`college-id-${side}-error`} role="alert">{fileErrors[side]}</p>
                  )}
                </div>
              );
            })}
          </div>

          <p className="cc-field-hint">PNG, JPG, or JPEG. Maximum file size: 5 MB per image.</p>
          {submitError && <p className="cc-field-error" role="alert">{submitError}</p>}
          {success && <p className="cc-verification-success" role="status">{success}</p>}
          <button
            type="submit"
            className="cc-verification-submit"
            disabled={submitting || !files.front || !files.back}
          >
            <UploadCloudIcon width={18} height={18} aria-hidden="true" />
            {submitting ? 'Submitting ID...' : 'Submit ID for verification'}
          </button>
        </form>
      </div>
    </section>
  );
}