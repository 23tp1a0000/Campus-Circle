import { Link } from 'react-router-dom';
import { ChevronRightIcon, ImageIcon, PlusIcon } from '../icons';
import { formatPrice, formatRelativeTime } from '../../utils/formatters';
import { mediaUrl } from '../../utils/media';
import { statusChip } from './ProfileHero';

/** Top three listings, each row a link straight to the listing page. */
export default function LatestListingsCard({ summary }) {
  const items = (summary?.latest_listings || []).slice(0, 3);
  const total = summary?.total_listings ?? 0;

  return (
    <section className="cc-pg-card" aria-label="Latest listings">
      <header className="cc-pg-card-head">
        <div>
          <h2>Latest listings</h2>
          <p>{total} total</p>
        </div>
        <Link to="/my-listings" className="cc-pg-textlink">
          Manage all <ChevronRightIcon width={14} height={14} aria-hidden="true" />
        </Link>
      </header>

      {items.length === 0 ? (
        <div className="cc-pg-empty">
          <span className="cc-pg-empty-art" aria-hidden="true"><ImageIcon width={20} height={20} /></span>
          <p>Nothing listed yet. Your first ad takes about a minute.</p>
          <Link to="/sell" className="cc-ui-btn sm"><PlusIcon width={14} height={14} aria-hidden="true" /> Sell an item</Link>
        </div>
      ) : (
        <ul className="cc-pg-listing-list">
          {items.map((l) => {
            const src = mediaUrl(l.primary_image_url);
            const chip = statusChip(l.status);
            return (
              <li key={l.id}>
                <Link to={`/listings/${l.id}`} className="cc-pg-listing">
                  <span className="cc-pg-thumb">
                    {src ? <img src={src} alt="" loading="lazy" /> : <ImageIcon width={17} height={17} aria-hidden="true" />}
                  </span>
                  <span className="cc-pg-listing-text">
                    <strong>{l.title}</strong>
                    <small>
                      <span className="cc-pg-price">{formatPrice(l.price)}</span>
                      <i aria-hidden="true">·</i>
                      {formatRelativeTime(l.created_at)}
                    </small>
                  </span>
                  <span className={`cc-pg-status ${chip.cls}`}>{chip.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
