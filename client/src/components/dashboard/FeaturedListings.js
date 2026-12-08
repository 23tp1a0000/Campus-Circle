import { Link } from 'react-router-dom';
import ListingCard from './ListingCard';
import DashboardEmptyState from './DashboardEmptyState';
import { ShoppingBagIcon, ArrowRightIcon } from '../icons';

export default function FeaturedListings({ listings, onFavoriteChanged }) {
  return (
    <section className="cc-db-panel cc-db-featured" aria-labelledby="cc-db-featured-title">
      <div className="cc-db-panel-head">
        <div>
          <h2 id="cc-db-featured-title">Featured listings</h2>
          <p className="cc-db-panel-sub">
            {listings.length > 0
              ? 'Popular items from verified students near you.'
              : 'Be the first to post something on your campus.'}
          </p>
        </div>
        <Link to="/marketplace" className="cc-db-panel-link">
          View all
          <ArrowRightIcon width={13} height={13} aria-hidden="true" />
        </Link>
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
