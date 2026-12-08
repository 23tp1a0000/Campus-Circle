import { Link } from 'react-router-dom';
import { ArrowRightIcon, GridIcon, UserIcon, TagIcon, SparkIcon } from '../icons';

/**
 * Campus rail card: who you are trading with, and what is moving inside that
 * campus. Replaces the old "Your campus" card, which repeated facts the hero
 * snapshot already shows.
 */
export default function CampusStats({ stats, categories = [], trending }) {
  if (!stats?.has_college) {
    return (
      <section className="cc-db-panel">
        <div className="cc-db-panel-head">
          <h2>Your campus</h2>
        </div>
        <p className="cc-db-panel-hint">
          Add your college to see your campus community and trade with students nearby.
        </p>
        <Link to="/profile" className="cc-ui-btn sm">
          Complete profile
        </Link>
      </section>
    );
  }

  const busiest = [...categories]
    .filter((c) => (c.listing_count || 0) > 0)
    .sort((a, b) => (b.listing_count || 0) - (a.listing_count || 0))
    .slice(0, 3);

  const maxCount = busiest.length ? Math.max(...busiest.map((c) => c.listing_count || 0)) : 1;

  return (
    <section className="cc-db-panel cc-db-campus" aria-labelledby="cc-db-campus-title">
      <div className="cc-db-panel-head">
        <h2 id="cc-db-campus-title">Your campus</h2>
        {stats.is_verified_community && (
          <span className="cc-db-tag ok">Verified</span>
        )}
      </div>

      <div className="cc-db-campus-name">
        <span className="cc-db-campus-mark" aria-hidden="true">
          <SparkIcon width={17} height={17} />
        </span>
        <div>
          <strong>{stats.college_name}</strong>
          <span>{trending?.most_saved?.label ? 'Trading right now' : 'Student community'}</span>
        </div>
      </div>

      <dl className="cc-db-campus-metrics">
        <div>
          <dt><TagIcon width={14} height={14} aria-hidden="true" /> Items</dt>
          <dd>{stats.active_listings}</dd>
        </div>
        <div>
          <dt><UserIcon width={14} height={14} aria-hidden="true" /> Students</dt>
          <dd>{stats.students}</dd>
        </div>
        <div>
          <dt><GridIcon width={14} height={14} aria-hidden="true" /> Categories</dt>
          <dd>{stats.active_categories}</dd>
        </div>
      </dl>

      {busiest.length > 0 && (
        <div className="cc-db-campus-bars">
          <span className="cc-db-campus-bars-title">Busiest categories</span>
          {busiest.map((c) => (
            <div className="cc-db-campus-bar" key={c.id}>
              <span className="cc-db-campus-bar-label">{c.name}</span>
              <span className="cc-db-campus-bar-track">
                <i style={{ width: `${Math.max(8, ((c.listing_count || 0) / maxCount) * 100)}%` }} />
              </span>
              <span className="cc-db-campus-bar-value">{c.listing_count}</span>
            </div>
          ))}
        </div>
      )}

      <Link to="/marketplace" className="cc-db-panel-cta">
        Explore community
        <ArrowRightIcon width={14} height={14} aria-hidden="true" />
      </Link>
    </section>
  );
}
