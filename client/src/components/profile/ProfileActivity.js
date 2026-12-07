import { Link } from 'react-router-dom';
import { ImageIcon } from '../icons';
import { formatPrice, formatRelativeTime } from '../../utils/formatters';
import { mediaUrl } from '../../utils/media';

const CHIP = { ACTIVE: 'ok', SOLD: 'bad', RESERVED: 'warn' };

export default function ProfileActivity({ summary }) {
  const items = summary?.latest_listings || [];
  return (
    <section className="cc-ui-card cc-pf-card" aria-label="Latest listings">
      <div className="cc-pf-card-head">
        <div><h2>Latest listings</h2><p>{summary ? `${summary.total_listings} listing${summary.total_listings === 1 ? '' : 's'} in total` : 'Your recent activity'}</p></div>
        <Link to="/my-listings" className="cc-db-link">Manage →</Link>
      </div>
      {items.length === 0 ? (
        <div className="cc-db-empty"><p>You haven&rsquo;t posted anything yet.</p><Link to="/sell" className="cc-ui-btn sm">Sell an item</Link></div>
      ) : (
        <ul className="cc-pf-listings">
          {items.map((l) => {
            const src = mediaUrl(l.primary_image_url);
            const s = String(l.status || '').toUpperCase();
            return (
              <li key={l.id}>
                <Link to={`/listings/${l.id}`} className="cc-pf-listing">
                  <span className="cc-pf-listing-thumb">{src ? <img src={src} alt="" loading="lazy" /> : <ImageIcon width={18} height={18} />}</span>
                  <span className="cc-pf-listing-info"><strong>{l.title}</strong><small>{formatPrice(l.price)} · {formatRelativeTime(l.created_at)}</small></span>
                  <span className={`cc-ui-chip ${CHIP[s] || ''}`}>{s ? s[0] + s.slice(1).toLowerCase() : ''}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
