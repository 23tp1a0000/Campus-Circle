import { ShieldCheckIcon, ImageIcon, MapPinIcon } from '../icons';
import { CONDITION_LABELS } from '../marketplace/constants';
import { formatPrice } from '../../utils/formatters';
import { mediaUrl, initials } from '../../utils/media';

/**
 * Live preview of the listing being created.
 *
 * Sits under the photo panel so the left column carries its own weight and the
 * seller can see the card exactly as a buyer will — the single most useful
 * piece of feedback while filling the form.
 */
export default function ListingPreview({ values, cover, seller }) {
  const title = (values.title || '').trim();
  const price = values.price !== '' && values.price != null ? Number(values.price) : null;
  const avatar = mediaUrl(seller?.profile_image_url);

  return (
    <div className="cc-lp">
      <div className="cc-lp-head">
        <h3>Buyer preview</h3>
        <span className="cc-lp-live">Live</span>
      </div>

      <article className="cc-lp-card">
        <div className="cc-lp-media">
          {cover ? (
            <img src={cover} alt="" />
          ) : (
            <span className="cc-lp-placeholder">
              <ImageIcon width={24} height={24} aria-hidden="true" />
            </span>
          )}
          {values.condition && <span className="cc-lp-tag">{CONDITION_LABELS[values.condition] || values.condition}</span>}
        </div>

        <div className="cc-lp-body">
          <p className={`cc-lp-price${price == null ? ' is-empty' : ''}`}>
            {price == null ? '₹—' : formatPrice(price)}
            {values.negotiable && <em>Negotiable</em>}
          </p>
          <p className={`cc-lp-title${title ? '' : ' is-empty'}`}>{title || 'Your item title'}</p>
          {values.location && (
            <p className="cc-lp-loc">
              <MapPinIcon width={11} height={11} aria-hidden="true" />
              {values.location}
            </p>
          )}
          <div className="cc-lp-seller">
            <span className="cc-lp-avatar">
              {avatar ? <img src={avatar} alt="" /> : initials(seller?.full_name || 'You')}
            </span>
            <span>{seller?.full_name || 'You'}</span>
            {seller?.is_verified && (
              <span className="cc-lp-verified">
                <ShieldCheckIcon width={11} height={11} aria-hidden="true" /> Verified
              </span>
            )}
          </div>
        </div>
      </article>

    </div>
  );
}
