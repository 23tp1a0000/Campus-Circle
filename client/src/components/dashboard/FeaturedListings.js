import { Link } from 'react-router-dom';
import ListingCard from './ListingCard';
import DashboardEmptyState from './DashboardEmptyState';
import { ShoppingBagIcon } from '../icons';

export default function FeaturedListings({ listings, onFavoriteChanged }) {
  return (
    <section className="cc-db-section cc-ui-card">
      <div className="cc-db-sec-head">
        <div>
          <h2>Featured listings</h2>
          <p>Popular items from verified students near you.</p>
        </div>
        <Link to="/marketplace" className="cc-db-link">View all →</Link>
      </div>
      {listings.length === 0 ? (
        <DashboardEmptyState
          icon={<ShoppingBagIcon width={22} height={22} />}
          title="No listings available yet. Be the first to post one."
          action={<Link to="/sell" className="cc-ui-btn sm">Sell an item</Link>}
        />
      ) : (
        <div className="cc-db-listing-grid">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} onFavoriteChanged={onFavoriteChanged} />
          ))}
        </div>
      )}
    </section>
  );
}
