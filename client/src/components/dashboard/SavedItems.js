import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HeartIcon, ImageIcon } from '../icons';
import DashboardEmptyState from './DashboardEmptyState';
import FavoriteButton from './FavoriteButton';
import { formatPrice } from '../../utils/formatters';
import { mediaUrl } from '../../utils/media';

function Thumb({ item }) {
  const [failed, setFailed] = useState(false);
  const src = mediaUrl(item.primary_image_url);
  return (
    <Link to={`/listings/${item.id}`} className="cc-db-saved-thumb" tabIndex={-1} aria-hidden="true">
      {src && !failed ? <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} /> : <ImageIcon width={18} height={18} />}
    </Link>
  );
}

export default function SavedItems({ items, total, onChanged }) {
  return (
    <section className="cc-ui-card cc-db-side-card">
      <div className="cc-db-sec-head">
        <h2>Saved items</h2>
        {total > 0 && <Link to="/favorites" className="cc-db-link">View all ({total})</Link>}
      </div>
      {items.length === 0 ? (
        <DashboardEmptyState
          icon={<HeartIcon width={20} height={20} />}
          title="You haven't saved any items yet."
          action={<Link to="/marketplace" className="cc-ui-btn sm ghost">Browse marketplace</Link>}
        />
      ) : (
        <ul className="cc-db-saved">
          {items.map((item) => (
            <li key={item.id}>
              <Thumb item={item} />
              <Link to={`/listings/${item.id}`} className="cc-db-saved-info">
                <strong>{item.title}</strong>
                <span>
                  {formatPrice(item.price)}
                  {item.condition ? ` · ${item.condition.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())}` : ''}
                  {String(item.status || '').toUpperCase() === 'SOLD' ? ' · Sold' : String(item.status || '').toUpperCase() === 'RESERVED' ? ' · Reserved' : ''}
                </span>
              </Link>
              <FavoriteButton listingId={item.id} initialFavorited onChanged={(f) => onChanged?.(item.id, f)} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
