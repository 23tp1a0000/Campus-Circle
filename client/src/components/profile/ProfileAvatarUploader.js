import { useEffect, useRef, useState } from 'react';
import { CameraIcon } from '../icons';
import { mediaUrl, initials } from '../../utils/media';
import { getErrorMessage } from '../../utils/apiError';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export default function ProfileAvatarUploader({ fullName, imageUrl, onUpload, onRemove }) {
  const inputRef = useRef(null);
  const timerRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const flashSuccess = (msg) => {
    setSuccess(msg);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setSuccess(''), 3500);
  };

  const openPicker = () => {
    if (!busy) inputRef.current?.click();
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    setSuccess('');
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Please choose a JPG, PNG or WebP image.');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError('That image is too large. The maximum size is 5 MB.');
      return;
    }
    const localUrl = URL.createObjectURL(file);
    setPreview(localUrl);
    setBusy(true);
    try {
      await onUpload(file);
      flashSuccess('Profile photo updated.');
    } catch (uploadError) {
      setError(getErrorMessage(uploadError, 'We could not save your photo. Please try again.'));
    } finally {
      setBusy(false);
      URL.revokeObjectURL(localUrl);
      setPreview(null);
    }
  };

  const handleRemove = async () => {
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      await onRemove();
      flashSuccess('Profile photo removed.');
    } catch (removeError) {
      setError(getErrorMessage(removeError, 'We could not remove your photo. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const displaySrc = preview || mediaUrl(imageUrl);

  return (
    <div className="cc-pf-avatar-wrap">
      <div className={`cc-pf-avatar${busy ? ' is-busy' : ''}`}>
        <div className="cc-pf-avatar-img">
          {displaySrc ? <img src={displaySrc} alt={fullName ? `${fullName}'s profile photo` : 'Your profile photo'} /> : <span>{initials(fullName)}</span>}
        </div>
        <button type="button" className="cc-pf-avatar-btn" onClick={openPicker} disabled={busy} aria-label="Change profile photo">
          <CameraIcon width={16} height={16} aria-hidden="true" />
        </button>
        <input ref={inputRef} type="file" className="cc-visually-hidden" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} aria-label="Upload profile photo" tabIndex={-1} />
      </div>
      <div className="cc-pf-avatar-actions">
        <button type="button" className="cc-ui-btn sm ghost" onClick={openPicker} disabled={busy}>
          {busy ? 'Uploading…' : imageUrl ? 'Replace photo' : 'Upload photo'}
        </button>
        {imageUrl && !busy && (
          <button type="button" className="cc-ui-btn sm danger" onClick={handleRemove}>Remove</button>
        )}
      </div>
      <div aria-live="polite" className="cc-pf-avatar-msg">
        {error && <p className="cc-ui-error" role="alert">{error}</p>}
        {success && <p className="cc-pf-success">{success}</p>}
      </div>
    </div>
  );
}
