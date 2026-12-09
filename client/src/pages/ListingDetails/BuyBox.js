import { Link } from 'react-router-dom';
import { CONDITION_LABELS } from '../../components/marketplace/constants';
import { StatusChip } from '../../components/marketplace/Feedback';
import { formatPrice } from '../../utils/formatters';
import {
  HeartIcon, MapPinIcon, MessageIcon, ShieldCheckIcon, ClockIcon, TagIcon, BoltIcon,
  EditIcon, TrashIcon, CheckCircleIcon, EyeIcon,
} from '../../components/icons';

const Stars = ({ rating, count }) => (
  <span className="pdp-stars" aria-label={`Rated ${rating} out of 5 from ${count} reviews`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <svg key={n} width="13" height="13" viewBox="0 0 24 24" aria-hidden="true" className={n <= Math.round(rating) ? 'is-on' : ''}>
        <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" fill="currentColor" />
      </svg>
    ))}
    <b>{rating}</b>
  </span>
);

/** One trust tile; renders nothing when there is no honest number behind it. */
function Fact({ Icon, label, value, tone }) {
  if (value == null) return null;
  return (
    <li className={`pdp-fact${tone ? ` tone-${tone}` : ''}`}>
      <span className="pdp-fact-icon" aria-hidden="true"><Icon width={15} height={15} /></span>
      <span className="pdp-fact-body">
        <b>{value}</b>
        <em>{label}</em>
      </span>
    </li>
  );
}

/**
 * The right-hand column: identity, price, trust, and the actions.
 *
 * It is the sticky half of the page — on a long read the price and the
 * "Message seller" button stay reachable, which is the whole point of a PDP.
 */
export default function BuyBox({
  listing, busy, onMessage, onToggleFav, onSetStatus, onDelete, msg,
}) {
  const active = listing.status === 'ACTIVE';
  const isOwner = listing.is_owner;
  const trust = listing.trust || {};
  const listedOn = new Date(listing.created_at);
  const days = Math.max(0, Math.floor((Date.now() - listedOn.getTime()) / 86400000));

  return (
    <aside className="pdp-buy" aria-label="Item summary">
      <div className="pdp-buy-top">
        <div className="pdp-chips">
          <StatusChip status={listing.status} />
          <span className="pdp-chip">{CONDITION_LABELS[listing.condition] || listing.condition}</span>
          {listing.category_name && (
            <Link className="pdp-chip is-link" to={`/marketplace?category=${listing.category_id}`}>
              {listing.category_name}
            </Link>
          )}
        </div>

        <h1 className="pdp-title">{listing.title}</h1>

        <div className="pdp-price-row">
          <p className="pdp-price">{formatPrice(listing.price)}</p>
          {listing.negotiable && <span className="pdp-negotiable">Negotiable</span>}
        </div>

        {trust.price_vs_average != null && Math.abs(trust.price_vs_average) >= 5 && (
          <p className={`pdp-price-note${trust.price_vs_average < 0 ? ' is-good' : ''}`}>
            <TagIcon width={12} height={12} aria-hidden="true" />
            {Math.abs(trust.price_vs_average)}% {trust.price_vs_average < 0 ? 'below' : 'above'} the average
            {listing.category_name ? ` ${listing.category_name}` : ''} price
          </p>
        )}

        <div className="pdp-meta">
          {listing.location && (
            <span><MapPinIcon width={13} height={13} aria-hidden="true" /> {listing.location}</span>
          )}
          <span><ClockIcon width={13} height={13} aria-hidden="true" /> {days === 0 ? 'Listed today' : `Listed ${days}d ago`}</span>
        </div>

        {!isOwner && listing.seller_rating_avg != null && (
          <Stars rating={listing.seller_rating_avg} count={listing.seller_rating_count} />
        )}
      </div>

      {Object.values(trust).some((v) => v != null && v !== false) && (
        <ul className="pdp-facts">
          <Fact
            Icon={ShieldCheckIcon}
            tone="ok"
            label="Verified campus"
            value={trust.is_verified_community ? 'Yes' : null}
          />
          <Fact
            Icon={CheckCircleIcon}
            tone="blue"
            label={trust.seller_sales === 1 ? 'item sold' : 'items sold'}
            value={trust.seller_sales > 0 ? trust.seller_sales : null}
          />
          <Fact
            Icon={BoltIcon}
            tone="amber"
            label="typical reply"
            value={trust.seller_response_minutes != null ? `${trust.seller_response_minutes}m` : null}
          />
          <Fact
            Icon={EyeIcon}
            tone="violet"
            label="views"
            value={listing.views_count}
          />
          <Fact
            Icon={HeartIcon}
            tone="rose"
            label="saved"
            value={listing.favorites_count}
          />
        </ul>
      )}

      <div className="pdp-actions">
        {isOwner ? (
          <>
            <Link className="pdp-btn primary" to={`/listings/${listing.id}/edit`}>
              <EditIcon width={16} height={16} aria-hidden="true" /> Edit listing
            </Link>
            <div className="pdp-owner-status">
              {listing.status !== 'ACTIVE' && (
                <button type="button" className="pdp-btn" disabled={!!busy} onClick={() => onSetStatus('ACTIVE')}>
                  Mark active
                </button>
              )}
              {listing.status !== 'RESERVED' && (
                <button type="button" className="pdp-btn" disabled={!!busy} onClick={() => onSetStatus('RESERVED')}>
                  Reserve
                </button>
              )}
              {listing.status !== 'SOLD' && (
                <button type="button" className="pdp-btn" disabled={!!busy} onClick={() => onSetStatus('SOLD')}>
                  Mark sold
                </button>
              )}
            </div>
            <button type="button" className="pdp-btn danger" disabled={!!busy} onClick={onDelete}>
              <TrashIcon width={15} height={15} aria-hidden="true" /> Delete
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="pdp-btn primary"
              disabled={!!busy || (!listing.conversation_id && !active)}
              onClick={onMessage}
            >
              <MessageIcon width={16} height={16} aria-hidden="true" />
              {busy === 'msg' ? 'Opening chat…' : listing.conversation_id ? 'Open chat' : 'Message seller'}
            </button>
            <button
              type="button"
              className={`pdp-btn ghost pdp-save${listing.is_favorited ? ' is-on' : ''}`}
              aria-pressed={listing.is_favorited}
              disabled={!!busy || (!active && !listing.is_favorited)}
              onClick={onToggleFav}
            >
              <HeartIcon width={16} height={16} aria-hidden="true" />
              {listing.is_favorited ? 'Saved' : 'Save'}
            </button>
            {!active && !listing.conversation_id && (
              <p className="pdp-hint">Messaging is closed — this item is no longer available.</p>
            )}
          </>
        )}
      </div>

      {msg.text && (
        <p className={`pdp-msg ${msg.type}`} role={msg.type === 'error' ? 'alert' : 'status'}>{msg.text}</p>
      )}
    </aside>
  );
}
