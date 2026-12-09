import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ListingFormFields, { EMPTY_LISTING } from '../../components/listings/ListingFormFields';
import { parseListingError, validateListing } from '../../components/listings/listingErrors';
import ImageUploader from '../../components/marketplace/ImageUploader';
import ListingPreview from '../../components/listings/ListingPreview';
import { LoginPrompt, isUnauthorized } from '../../components/marketplace/Feedback';
import { MAX_IMAGES } from '../../components/marketplace/constants';
import { createListing } from '../../services/listingService';
import { getCategories } from '../../services/marketplaceService';
import { useAuth } from '../../context/AuthContext';
import '../../components/marketplace/marketplace.css';
import '../../components/marketplace/uploader.css';
import './create.css';

export default function CreateListing() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState(EMPTY_LISTING);
  const [images, setImages] = useState([]);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [categories, setCategories] = useState([]);
  const [catError, setCatError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const summaryRef = useRef(null);

  useEffect(() => {
    getCategories().then(setCategories).catch(() => setCatError(true));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    const v = validateListing(values);
    setErrors(v);
    setFormError('');
    if (Object.keys(v).length) {
      setFormError('Please fix the highlighted fields.');
      document.getElementById({ title: 'lf-title', description: 'lf-desc', price: 'lf-price', category: 'lf-cat', condition: 'lf-cond', location: 'lf-loc' }[Object.keys(v)[0]])?.focus();
      return;
    }
    setBusy(true);
    setProgress(0);
    try {
      const listing = await createListing({
        title: values.title.trim(), description: values.description.trim(), price: Number(values.price),
        negotiable: values.negotiable, condition: values.condition, category_id: values.category_id, location: values.location.trim(),
      }, images.map((i) => i.file), { onProgress: setProgress });
      navigate(`/listings/${listing.id}`, { replace: true, state: { justCreated: true } });
    } catch (err) {
      if (isUnauthorized(err)) { setFormError('Your session has expired. Please log in again.'); }
      else {
        const parsed = parseListingError(err);
        setErrors(parsed.fields);
        setFormError(parsed.form || (Object.keys(parsed.fields).length ? 'Please fix the highlighted fields.' : ''));
      }
      summaryRef.current?.focus();
      setBusy(false);
    }
  };

  if (!isAuthenticated) return <div className="cc-ui-page"><LoginPrompt title="Sign in to sell an item" /></div>;

  return (
    <div className="cc-ui-page cc-sell">
      <header className="cc-sell-head">
        <div>
          <span className="cc-ui-eyebrow">Sell</span>
          <h1>List an item</h1>
        </div>
        <div className="cc-sell-head-actions">
          <span className="cc-sell-step">Photos first, then details</span>
          <Link to="/my-listings" className="cc-ui-btn ghost sm">My listings</Link>
        </div>
      </header>

      <form className="cc-sell-grid" onSubmit={submit} noValidate aria-busy={busy}>
        {/* left: gallery */}
        <div className="cc-sell-side">
          <section className="cc-sell-panel cc-sell-photos" aria-labelledby="cc-sell-photos-title">
            <ImageUploader items={images} onChange={setImages} max={MAX_IMAGES} disabled={busy} />
          </section>
          <section className="cc-sell-panel cc-sell-preview" aria-label="Buyer preview">
            <ListingPreview values={values} cover={images[0]?.url} seller={user} />
          </section>
        </div>

        {/* right: details + submit */}
        <section className="cc-sell-panel cc-sell-details" aria-labelledby="cc-sell-details-title">
          <h2 className="cc-sell-panel-title" id="cc-sell-details-title">Item details</h2>
          <div ref={summaryRef} tabIndex={-1} aria-live="assertive">
            {formError && <div className="cc-ui-alert error" role="alert">{formError}</div>}
            {catError && <div className="cc-ui-alert error">Couldn’t load categories. Refresh the page to try again.</div>}
          </div>

          <ListingFormFields values={values} errors={errors} categories={categories} disabled={busy} onChange={setValues} />

          {busy && (
            <div className="mk-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="Upload progress">
              <span style={{ width: `${progress}%` }} />
            </div>
          )}

          <div className="cc-sell-actions">
            <Link to="/marketplace" className="cc-ui-btn ghost" aria-disabled={busy}>Cancel</Link>
            <button type="submit" className="cc-ui-btn" disabled={busy}>
              {busy ? (progress >= 100 ? 'Finishing…' : `Publishing… ${progress}%`) : 'Publish listing'}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
