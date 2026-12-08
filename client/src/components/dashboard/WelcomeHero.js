import { Link } from 'react-router-dom';
import { ArrowRightIcon, CheckCircleIcon, ShoppingBagIcon } from '../icons';

/* Greeting shifts with the campus clock — a small thing that makes the first
   screen feel alive rather than static. */
function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function initials(name) {
  if (!name) return 'CC';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

/**
 * Dashboard hero.
 *
 * Left: greeting, the campus the student belongs to, and the two primary
 * actions. Right: a live snapshot panel (verification, campus, profile
 * strength) so the most-consulted facts sit above the fold instead of being
 * buried in the side rail.
 */
export default function WelcomeHero({ userName, user, campusStats, completion, myStats }) {
  const firstName = userName ? userName.trim().split(/\s+/)[0] : null;
  const verified = Boolean(user?.is_verified);
  const hasCollege = Boolean(campusStats?.has_college);
  const pct = completion?.percentage ?? 0;
  const myListings = myStats?.active_listings ?? 0;

  return (
    <section className="cc-db-hero" aria-labelledby="cc-db-hero-title">
      <div className="cc-db-hero-glow" aria-hidden="true">
        <i /><i /><i />
      </div>

      <div className="cc-db-hero-main">
        <span className="cc-db-welcome">
          <span className="cc-db-live-dot" aria-hidden="true" />
          {greeting()}
          {firstName ? `, ${firstName}` : ''}
        </span>

        <h1 id="cc-db-hero-title">
          Find great deals.
          <br />
          <span className="cc-db-hero-accent">Make new connections.</span>
        </h1>

        <p>
          {hasCollege
            ? `Browse, buy and sell with verified students at ${campusStats.college_name}.`
            : 'Browse, buy and sell with verified students in your campus community.'}
        </p>

        <div className="cc-db-hero-actions">
          <Link to="/marketplace" className="cc-ui-btn cc-db-cta">
            Explore Marketplace
            <ArrowRightIcon width={16} height={16} aria-hidden="true" />
          </Link>
          <Link to="/sell" className="cc-ui-btn ghost cc-db-cta">
            <ShoppingBagIcon width={16} height={16} aria-hidden="true" />
            Sell an item
          </Link>
        </div>
      </div>

      <aside className="cc-db-snapshot" aria-label="Your snapshot">
        <div className="cc-db-snap-head">
          <span className="cc-db-snap-avatar" aria-hidden="true">
            {user?.profile_image_url ? (
              <img src={user.profile_image_url} alt="" />
            ) : (
              initials(userName)
            )}
          </span>
          <div className="cc-db-snap-id">
            <strong>{userName || 'Student'}</strong>
            <span>{user?.college_name || 'No campus yet'}</span>
          </div>
          <span className={`cc-db-verify-pill${verified ? ' ok' : ' pending'}`}>
            {verified ? 'Verified' : 'Pending'}
          </span>
        </div>

        <dl className="cc-db-snap-grid">
          <div>
            <dt>Your listings</dt>
            <dd>{myListings}</dd>
          </div>
          <div>
            <dt>Campus items</dt>
            <dd>{campusStats?.active_listings ?? 0}</dd>
          </div>
          <div>
            <dt>Students</dt>
            <dd>{campusStats?.students ?? 0}</dd>
          </div>
        </dl>

        <div className="cc-db-snap-progress">
          <div className="cc-db-snap-progress-top">
            <span>Profile strength</span>
            <strong>{pct}%</strong>
          </div>
          <div className="cc-db-snap-track">
            <i style={{ width: `${pct}%` }} />
          </div>
          {pct < 100 && (
            <Link to="/profile" className="cc-db-snap-link">
              Complete your profile
              <ArrowRightIcon width={13} height={13} aria-hidden="true" />
            </Link>
          )}
        </div>

        <span className="cc-db-snap-verified">
          <CheckCircleIcon width={13} height={13} aria-hidden="true" />
          {campusStats?.is_verified_community ? 'Verified campus community' : 'Student-only marketplace'}
        </span>
      </aside>
    </section>
  );
}
