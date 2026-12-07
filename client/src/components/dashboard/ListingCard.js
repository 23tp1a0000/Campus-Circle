import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheckIcon, ImageIcon, MapPinIcon } from '../icons';
import FavoriteButton from './FavoriteButton';
import { formatPrice } from '../../utils/formatters';
import { mediaUrl, initials } from '../../utils/media';
import './listingCard.css';

const CONDITION_LABELS = {
  NEW: 'New',
  LIKE_NEW: 'Like New',
  GOOD: 'Good',
  FAIR: 'Fair',
  POOR: 'Poor',
};

// Works with dashboard summary objects and marketplace card objects.
// The title link is stretched over the whole card (::after) so the favorite
// button is a sibling control, not nested inside an anchor.
export default function ListingCard({ listing, onFavoriteChanged, compact = false }) {
  const [imgFailed, setImgFailed] = useState(false);
  const status = String(listing.status || '').toUpperCase();
  const ribbon = status === 'SOLD' ? 'Sold' : status === 'RESERVED' ? 'Reserved' : null;
  const src = mediaUrl(listing.primary_image_url);
  const sellerAvatar = mediaUrl(listing.seller?.profile_image_url);

  return (
    <article className={`cc-listing-card${compact ? ' cc-listing-card-compact' : ''}${ribbon ? ' is-unavailable' : ''}`}>
      <div className="cc-listing-card-media">
        {src && !imgFailed ? (
          <img src={src} alt="" loading="lazy" onError={() => setImgFailed(true)} />
        ) : (
          <div className="cc-listing-card-placeholder"><ImageIcon width={28} height={28} /></div>
        )}
        {ribbon && <span className={`cc-listing-card-ribbon ${ribbon.toLowerCase()}`}>{ribbon}</span>}
        {listing.seller?.is_verified && (
          <span className="cc-listing-card-verified"><ShieldCheckIcon width={12} height={12} /> Verified</span>
        )}
        <FavoriteButton
          listingId={listing.id}
          initialFavorited={listing.is_favorited}
          onChanged={(favorited) => onFavoriteChanged?.(listing.id, favorited)}
          className="cc-listing-card-heart"
        />
      </div>
      <div className="cc-listing-card-body">
        <p className="cc-listing-card-price">{formatPrice(listing.price)}</p>
        <h3 className="cc-listing-card-title">
          <Link to={`/listings/${listing.id}`} className="cc-listing-card-link">{listing.title}</Link>
        </h3>
        <p className="cc-listing-card-meta">
          {listing.condition && <span className="cc-listing-card-condition">{CONDITION_LABELS[listing.condition] || listing.condition}</span>}
          {listing.category_name && <span>{listing.category_name}</span>}
        </p>
        {listing.location && (
          <p className="cc-listing-card-location"><MapPinIcon width={12} height={12} aria-hidden="true" /> {listing.location}</p>
        )}
        {listing.seller?.full_name && (
          <div className="cc-listing-card-seller">
            <span className="cc-listing-card-seller-avatar">
              {sellerAvatar ? <img src={sellerAvatar} alt="" /> : initials(listing.seller.full_name)}
            </span>
            <span>{listing.seller.full_name}</span>
          </div>
        )}
      </div>
    </article>
  );
}
