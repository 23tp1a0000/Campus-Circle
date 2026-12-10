import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ListingFormFields from '../../components/listings/ListingFormFields';
import SmartBackButton from '../../components/common/SmartBackButton';
import { parseListingError, validateListing } from '../../components/listings/listingErrors';
import ImageUploader from '../../components/marketplace/ImageUploader';
import ConfirmDialog from '../../components/marketplace/ConfirmDialog';
import { EmptyState, ErrorState, LoginPrompt, StatusChip, isNotFound, isUnauthorized } from '../../components/marketplace/Feedback';
import { MAX_IMAGES } from '../../components/marketplace/constants';
import useLoad from '../../components/marketplace/useLoad';
import { addListingImages, deleteListing, getListing, removeListingImage, setPrimaryImage, updateListing } from '../../services/listingService';
import { getCategories } from '../../services/marketplaceService';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../utils/apiError';
import { mediaUrl } from '../../utils/media';
import '../../components/marketplace/marketplace.css';
import '../../components/marketplace/uploader.css';
import '../CreateListing/create.css';

const toValues = (l) => ({
  title: l.title, description: l.description || '', price: String(l.price), negotiable: !!l.negotiable,
  condition: l.condition, category_id: l.category_id, location: l.location || '',
});

export default function EditListing() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { data: listing, error, loading, reload, setData } = useLoad(() => (isAuthenticated ? getListing(id) : Promise.resolve(null)), [id, isAuthenticated]);
  const [categories, setCategories] = useState([]);
  const [values, setValues] = useState(null);
  const [status, setStatus] = useState('ACTIVE');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saved, setSaved] = useState('');
  const [saving, setSaving] = useState(false);
  const [newImages, setNewImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [imgBusy, setImgBusy] = useState(null);
  const [imgError, setImgError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const initialised = useRef(null);

  useEffect(() => { getCategories().then(setCategories).catch(() => {}); }, []);
  useEffect(() => {
    if (listing && initialised.current !== listing.id) {
      initialised.current = listing.id;
      setValues(toValues(listing));
      setStatus(listing.status);
    }
  }, [listing]);

  if (!isAuthenticated) return <div className="cc-ui-page"><LoginPrompt title="Sign in to edit your listing" /></div>;
  if (loading || (listing && !values)) return <div className="cc-ui-page mk-narrow"><SmartBackButton fallback="/my-listings" label="Back" ariaLabel="Back to my listings" /><div className="cc-ui-skeleton" style={{ height: 520 }} aria-label="Loading listing" role="status" /></div>;
  if (error) {
    return (
      <div className="cc-ui-page mk-narrow">
        {!isNotFound(error) && !isUnauthorized(error) && <SmartBackButton fallback="/my-listings" label="Back to my listings" />}
        {isNotFound(error)
          ? <EmptyState title="Listing not found">It may have been removed. <Link to="/my-listings">Back to my listings</Link></EmptyState>
          : isUnauthorized(error) ? <LoginPrompt title="Your session has expired" /> : <ErrorState error={error} onRetry={reload} title="Couldn't load listing" />}
      </div>
    );
  }
  if (!listing) return null;
  if (!listing.is_owner) {
    return <div className="cc-ui-page mk-narrow"><EmptyState title="You can only edit your own listings"><Link className="cc-ui-btn" to={`/listings/${listing.id}`}>View listing</Link></EmptyState></div>;
  }

  const media = listing.media;
  const room = MAX_IMAGES - media.length;

  const save = async (e) => {
    e.preventDefault();
    setSaved('');
    const v = validateListing(values);
    setErrors(v);
    if (Object.keys(v).length) { setFormError('Please fix the highlighted fields.'); return; }
    setFormError('');
    setSaving(true);
    try {
      const updated = await updateListing(listing.id, {
        title: values.title.trim(), description: values.description.trim(), price: Number(values.price),
        negotiable: values.negotiable, condition: values.condition, category_id: values.category_id,
        location: values.location.trim(), status,
      });
      setData(updated);
      setValues(toValues(updated));
      setStatus(updated.status);
      setSaved('Changes saved.');
    } catch (err) {
      const parsed = parseListingError(err);
      setErrors(parsed.fields);
      setFormError(parsed.form || 'Please fix the highlighted fields.');
    } finally { setSaving(false); }
  };

  const imageAction = async (key, fn) => {
    setImgBusy(key); setImgError('');
    try { setData(await fn()); } catch (err) { setImgError(getErrorMessage(err, 'Could not update photos.')); } finally { setImgBusy(null); }
  };
  const uploadNew = async () => {
    setUploading(true); setProgress(0); setImgError('');
    try {
      const updated = await addListingImages(listing.id, newImages.map((i) => i.file), { onProgress: setProgress });
      setData(updated);
      setNewImages([]);
    } catch (err) { setImgError(getErrorMessage(err, 'Upload failed.')); } finally { setUploading(false); }
  };
  const doDelete = async () => {
    setDeleting(true); setDeleteError('');
    try { await deleteListing(listing.id); navigate('/my-listings', { replace: true }); }
    catch (err) { setDeleteError(getErrorMessage(err)); setDeleting(false); }
  };

  return (
    <div className="cc-ui-page cc-sell">
      <header className="cc-sell-head">
        <div>
          <SmartBackButton fallback={`/listings/${listing.id}`} label="Back to listing" ariaLabel="Go back to listing" />
          <span className="cc-ui-eyebrow">Edit</span>
          <h1>Edit listing</h1>
          <p>Currently <StatusChip status={listing.status} /></p>
        </div>
        <Link to={`/listings/${listing.id}`} className="cc-ui-btn ghost">View listing</Link>
      </header>

      <div className="cc-sell-grid">
      <section className="cc-sell-panel cc-sell-photos mk-form" aria-labelledby="ph-h">
        <h2 className="cc-sell-panel-title" id="ph-h">Photos <span className="cc-ui-hint">({media.length}/{MAX_IMAGES})</span></h2>
        <div aria-live="polite">{imgError && <div className="cc-ui-alert error" role="alert">{imgError}</div>}</div>
        {media.length === 0 ? <p className="cc-ui-hint">No photos yet — listings with photos get far more replies.</p> : (
          <ul className="mk-previews">
            {media.map((m, i) => (
              <li key={m.id} className="mk-preview">
                <img src={mediaUrl(m.url)} alt={`Listing photo ${i + 1}`} />
                {m.is_primary && <span className="mk-cover-tag">Cover</span>}
                <div className="mk-preview-actions">
                  {!m.is_primary && <button type="button" disabled={!!imgBusy} onClick={() => imageAction(`p${m.id}`, () => setPrimaryImage(listing.id, m.id))} aria-label={`Make photo ${i + 1} the cover`}>{imgBusy === `p${m.id}` ? '…' : 'Set cover'}</button>}
                  <button type="button" className="danger" disabled={!!imgBusy} onClick={() => imageAction(`d${m.id}`, () => removeListingImage(listing.id, m.id))} aria-label={`Remove photo ${i + 1}`}>{imgBusy === `d${m.id}` ? '…' : '✕'}</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {room > 0 ? (
          <>
            <ImageUploader items={newImages} onChange={setNewImages} max={room} disabled={uploading} label="Add photos" />
            {uploading && <div className="mk-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="Upload progress"><span style={{ width: `${progress}%` }} /></div>}
            {newImages.length > 0 && <button type="button" className="cc-ui-btn" onClick={uploadNew} disabled={uploading}>{uploading ? `Uploading… ${progress}%` : `Upload ${newImages.length} photo${newImages.length > 1 ? 's' : ''}`}</button>}
          </>
        ) : <p className="cc-ui-hint">Photo limit reached. Remove a photo to add another.</p>}
      </section>

      <div className="cc-sell-side">
      <form className="cc-sell-panel cc-sell-details mk-form" onSubmit={save} noValidate aria-busy={saving}>
        <h2 className="cc-sell-panel-title">Item details</h2>
        <div aria-live="polite">
          {formError && <div className="cc-ui-alert error" role="alert">{formError}</div>}
          {saved && <div className="cc-ui-alert success" role="status">{saved}</div>}
        </div>
        <fieldset className="mk-fieldset" disabled={saving}>
          <legend className="cc-ui-label">Status</legend>
          <div className="mk-chips" role="radiogroup" aria-label="Listing status">
            {['ACTIVE', 'RESERVED', 'SOLD'].map((s) => (
              <button key={s} type="button" role="radio" aria-checked={status === s} className="cc-ui-pill-btn" aria-pressed={status === s} onClick={() => setStatus(s)}>
                {{ ACTIVE: 'Active', RESERVED: 'Reserved', SOLD: 'Sold' }[s]}
              </button>
            ))}
          </div>
        </fieldset>
        <ListingFormFields values={values} errors={errors} categories={categories} disabled={saving} onChange={setValues} />
        <div className="cc-sell-actions">
          <button type="button" className="cc-ui-btn danger" onClick={() => { setDeleteError(''); setConfirmDelete(true); }}>Delete listing</button>
          <button type="submit" className="cc-ui-btn" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
        </div>
      </form>
      </div>

      </div>

      <ConfirmDialog open={confirmDelete} danger busy={deleting} error={deleteError} title="Delete this listing?"
        message="It will disappear from the marketplace and cannot be restored. Existing chats are kept."
        confirmLabel="Delete listing" onConfirm={doDelete} onCancel={() => setConfirmDelete(false)} />
    </div>
  );
}
