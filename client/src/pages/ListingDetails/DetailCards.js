import { useState } from 'react';
import { Link } from 'react-router-dom';
import { mediaUrl, initials } from '../../utils/media';
import { ShieldCheckIcon, ArrowRightIcon, StarIcon, ClockIcon, TagIcon } from '../../components/icons';

const memberSince = (iso) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : null;

/**
 * Seller panel. Shows the person, their verified state and the two facts that
 * matter before you message a stranger: how long they have been here, and how
 * many items they have actually sold.
 */
export function SellerCard({ seller, trust }) {
  const since = memberSince(seller.member_since);
  // A stored avatar URL can outlive the file behind it; fall back to initials
  // rather than leaving an empty block.
  const [avatarBroken, setAvatarBroken] = useState(false);
  const showPhoto = seller.profile_image_url && !avatarBroken;
  return (
    <section className="pdp-card pdp-seller" aria-labelledby="pdp-seller-title">
      <h2 id="pdp-seller-title">Seller</h2>

      <Link to={`/users/${seller.id}`} className="pdp-seller-link">
        <span className="pdp-seller-avatar">
          {showPhoto
            ? <img src={mediaUrl(seller.profile_image_url)} alt="" onError={() => setAvatarBroken(true)} />
            : initials(seller.full_name)}
        </span>
        <span className="pdp-seller-body">
          <strong>{seller.full_name}</strong>
          <small>{seller.college_name || 'Same campus'}</small>
        </span>
        <ArrowRightIcon width={15} height={15} aria-hidden="true" className="pdp-seller-go" />
      </Link>

      <ul className="pdp-seller-facts">
        {seller.is_verified && (
          <li className="ok"><ShieldCheckIcon width={14} height={14} aria-hidden="true" /> Verified student</li>
        )}
        {since && <li><ClockIcon width={14} height={14} aria-hidden="true" /> Joined {since}</li>}
        {seller.active_listings > 0 && (
          <li><TagIcon width={14} height={14} aria-hidden="true" /> {seller.active_listings} active {seller.active_listings === 1 ? 'listing' : 'listings'}</li>
        )}
        {trust?.seller_sales > 0 && (
          <li className="ok"><StarIcon width={14} height={14} aria-hidden="true" /> {trust.seller_sales} sold on campus</li>
        )}
      </ul>
    </section>
  );
}

/**
 * Description + a short "what to check" panel.
 *
 * The checklist is not filler: it is the buyer-protection guidance this app
 * already documents, surfaced at the exact moment someone is about to commit.
 */
export function DetailCard({ listing }) {
  return (
    <>
      <section className="pdp-card pdp-desc" aria-labelledby="pdp-desc-title">
        <h2 id="pdp-desc-title">About this item</h2>
        {listing.description ? (
          <p>{listing.description}</p>
        ) : (
          <p className="pdp-hint">The seller didn’t add a description. Ask them anything you need in chat.</p>
        )}
      </section>

      <section className="pdp-card pdp-checklist" aria-labelledby="pdp-check-title">
        <h2 id="pdp-check-title">Before you buy</h2>
        <ul>
          <li>Inspect the item in person before paying.</li>
          <li>Meet in a public campus spot.</li>
          <li>Pay only once you have the item in hand.</li>
        </ul>
      </section>
    </>
  );
}
