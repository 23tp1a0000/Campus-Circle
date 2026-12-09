import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CameraIcon, CheckCircleIcon, ClockIcon, AlertTriangleIcon, ShieldCheckIcon,
  GridIcon, SparkIcon, StarIcon,
} from '../icons';
import { initials, mediaUrl } from '../../utils/media';
import { formatPrice } from '../../utils/formatters';
import { getErrorMessage } from '../../utils/apiError';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

export const VERIFICATION_META = {
  VERIFIED: { label: 'Verified student', cls: 'ok', Icon: CheckCircleIcon },
  PENDING: { label: 'Verification pending', cls: 'warn', Icon: ClockIcon },
  REJECTED: { label: 'Verification rejected', cls: 'bad', Icon: AlertTriangleIcon },
  UNVERIFIED: { label: 'Not verified', cls: 'muted', Icon: ShieldCheckIcon },
};

/**
 * Hero identity card.
 *
 * The avatar *is* the upload control: clicking the circle or its camera badge
 * opens the hidden file input. There is deliberately no second "upload photo"
 * button underneath — that duplication was most of the clutter on this screen.
 * Only a quiet "Remove photo" link appears, and only once a photo exists.
 */
export default function ProfileHero({ profile, summary, onUploadAvatar, onRemoveAvatar, onToast }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const previewRef = useRef(null);

  useEffect(() => () => { if (previewRef.current) URL.revokeObjectURL(previewRef.current); }, []);

  const meta = VERIFICATION_META[profile.verification_status] || VERIFICATION_META.UNVERIFIED;
  const BadgeIcon = meta.Icon;
  const saved = mediaUrl(profile.profile_image_url);
  const shown = preview || saved;
  const ratings = summary?.ratings_count || 0;

  const college = profile.college?.short_name || profile.college?.name;
  const metaLine = [
    profile.username ? `@${profile.username}` : null,
    college,
    profile.department?.name,
    profile.year_of_study ? `Year ${profile.year_of_study}` : null,
  ].filter(Boolean);

  const pick = () => { if (!busy) inputRef.current?.click(); };

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');

    if (!ALLOWED_TYPES.includes(file.type)) {
      const message = 'Choose a JPG, PNG or WebP image.';
      setError(message);
      onToast?.error(message);
      return;
    }
    if (file.size > MAX_BYTES) {
      const message = 'That photo is larger than 5 MB. Try a smaller one.';
      setError(message);
      onToast?.error(message);
      return;
    }

    // Optimistic preview: the new photo shows instantly, the real file uploads
    // behind it, and a failure rolls the preview back to the saved avatar.
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const localUrl = URL.createObjectURL(file);
    previewRef.current = localUrl;
    setPreview(localUrl);
    setBusy(true);
    setProgress(0);
    try {
      await onUploadAvatar(file, { onProgress: setProgress });
      // Hand the slot back to the saved URL so the page is not left holding a
      // blob that dies on the next navigation.
      setPreview(null);
      URL.revokeObjectURL(localUrl);
      previewRef.current = null;
      onToast?.success('Profile photo updated.');
    } catch (uploadError) {
      setPreview(null);
      URL.revokeObjectURL(localUrl);
      previewRef.current = null;
      const message = getErrorMessage(uploadError, 'We could not save your photo. Please try again.');
      setError(message);
      onToast?.error(message);
    } finally {
      setBusy(false);
      setProgress(0);
    }
  };

  const handleRemove = async () => {
    setError('');
    setBusy(true);
    try {
      await onRemoveAvatar();
      onToast?.success('Profile photo removed.');
    } catch (removeError) {
      const message = getErrorMessage(removeError, 'We could not remove your photo.');
      setError(message);
      onToast?.error(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="cc-pg-hero" aria-label="Profile overview">
      <div className="cc-pg-cover" aria-hidden="true">
        <i /><i /><i />
      </div>

      <div className="cc-pg-hero-main">
        <div className="cc-pg-avatar-slot">
          <div className={`cc-pg-avatar${busy ? ' is-busy' : ''}`}>
            <button
              type="button"
              className="cc-pg-avatar-hit"
              onClick={pick}
              disabled={busy}
              aria-label={shown ? 'Change profile photo' : 'Upload a profile photo'}
            >
              {shown
                ? <img src={shown} alt="" />
                : <span aria-hidden="true">{initials(profile.full_name)}</span>}
            </button>
            <button
              type="button"
              className="cc-pg-avatar-cam"
              onClick={pick}
              disabled={busy}
              aria-label="Change profile photo"
              title="Change profile photo"
            >
              <CameraIcon width={15} height={15} aria-hidden="true" />
            </button>
            {busy && (
              <span className="cc-pg-avatar-progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Uploading photo">
                {progress}%
              </span>
            )}
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFile}
            className="mk-sr"
            tabIndex={-1}
            aria-hidden="true"
          />
        </div>

        <div className="cc-pg-identity">
          <div className="cc-pg-name-row">
            <h1 className="cc-pg-name">{profile.full_name}</h1>
            <span className={`cc-pg-verify-pill ${meta.cls}`}>
              <BadgeIcon width={13} height={13} aria-hidden="true" />
              {meta.label}
            </span>
          </div>

          <p className="cc-pg-meta">
            {metaLine.map((part, i) => (
              <span key={part}>
                {i > 0 && <i aria-hidden="true">·</i>}
                {part}
              </span>
            ))}
          </p>

          {profile.bio && <p className="cc-pg-bio">{profile.bio}</p>}

          <div className="cc-pg-avatar-foot">
            {saved && !busy && (
              <button type="button" className="cc-pg-linkbtn is-muted" onClick={handleRemove}>
                Remove photo
              </button>
            )}
            {error && <span className="cc-pg-inline-error" role="alert">{error}</span>}
          </div>
        </div>
      </div>

      <dl className="cc-pg-kpis">
        <div>
          <Link to="/my-listings" className="cc-pg-kpi">
            <dt>Active listings</dt>
            <dd>{summary?.active_listings ?? 0}</dd>
            <span className="cc-pg-kpi-hint" aria-hidden="true"><GridIcon width={12} height={12} /> Manage</span>
          </Link>
        </div>
        <div>
          <div className="cc-pg-kpi is-static">
            <dt>Sold</dt>
            <dd>{summary?.sold_listings ?? 0}</dd>
          </div>
        </div>
        <div>
          <Link to="/favorites" className="cc-pg-kpi">
            <dt>Saved</dt>
            <dd>{summary?.saved_items ?? 0}</dd>
            <span className="cc-pg-kpi-hint" aria-hidden="true"><SparkIcon width={12} height={12} /> View</span>
          </Link>
        </div>
        <div>
          <div className="cc-pg-kpi is-static">
            <dt>Seller rating</dt>
            <dd>
              {ratings
                ? <><StarIcon width={14} height={14} aria-hidden="true" /> {summary.rating_average?.toFixed(1)}</>
                : '—'}
            </dd>
            {!ratings && <span className="cc-pg-kpi-sub">No ratings yet</span>}
          </div>
        </div>
      </dl>
    </section>
  );
}

/** Small helper used by the Latest listings card for the status pill. */
export const statusChip = (status) => {
  const s = String(status || '').toUpperCase();
  if (s === 'ACTIVE') return { label: 'Active', cls: 'ok' };
  if (s === 'SOLD') return { label: 'Sold', cls: 'muted' };
  if (s === 'RESERVED') return { label: 'Reserved', cls: 'warn' };
  return { label: s ? s[0] + s.slice(1).toLowerCase() : '', cls: 'muted' };
};

export const listingPrice = (price) => formatPrice(price);
