import { Link } from 'react-router-dom';
import { ArrowRightIcon, ShieldCheckIcon, PlusIcon, ClockIcon, MapPinIcon } from '../icons';
import { mediaUrl, initials } from '../../utils/media';

/* Photo of the campus exchange itself — the same image the landing hero uses,
   so the product feels continuous rather than assembled from stock rotations. */
const HERO_PHOTO = '/landing/hero-exchange.jpg';

function greeting(hour = new Date().getHours()) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/**
 * Dashboard hero.
 *
 * Left  — a short greeting, one line of value, two actions.
 * Right — a single photo card carrying the student's identity and campus pulse.
 *
 * Text is deliberately reduced: the numbers moved into the metric strip below,
 * so the hero only has to say hello and offer the next step.
 */
export default function WelcomeHero({ user, campusStats, myStats }) {
  const firstName = (user?.full_name || 'there').trim().split(/\s+/)[0];
  const avatar = mediaUrl(user?.profile_image_url);
  const college = user?.college_name || campusStats?.college_name;
  const verified = Boolean(user?.is_verified);
  const campusItems = campusStats?.active_listings ?? 0;
  const myListings = myStats?.active_listings ?? 0;

  return (
    <section className="cc-db-hero" aria-labelledby="cc-db-hero-title">
      <span className="cc-db-hero-glow one" aria-hidden="true" />
      <span className="cc-db-hero-glow two" aria-hidden="true" />

      <div className="cc-db-hero-copy">
        <p className="cc-db-hero-hi">
          <span className="cc-db-hero-dot" aria-hidden="true" />
          {greeting()}, {firstName}
        </p>

        <h1 className="cc-db-hero-title" id="cc-db-hero-title">
          Your campus.
          <span className="accent"> Your marketplace.</span>
        </h1>

        <p className="cc-db-hero-line">
          {college ? (
            <>
              <MapPinIcon width={14} height={14} aria-hidden="true" />
              {college}
            </>
          ) : (
            'Verified students, trading in one place.'
          )}
        </p>

        <div className="cc-db-hero-actions">
          <Link to="/marketplace" className="cc-db-btn primary">
            Start browsing
            <ArrowRightIcon width={15} height={15} aria-hidden="true" />
          </Link>
          <Link to="/sell" className="cc-db-btn ghost">
            <PlusIcon width={15} height={15} aria-hidden="true" />
            Sell something
          </Link>
        </div>
      </div>

      <div className="cc-db-hero-card">
        <div className="cc-db-hero-photo">
          <img src={HERO_PHOTO} alt="" loading="eager" decoding="async" />
          <span className="cc-db-hero-photo-tag">
            {campusItems > 0 ? `${campusItems} items live` : 'Be the first to list'}
          </span>
        </div>

        <div className="cc-db-hero-id">
          <span className="cc-db-hero-avatar">
            {avatar ? <img src={avatar} alt="" /> : initials(user?.full_name)}
          </span>
          <div className="cc-db-hero-id-body">
            <strong>{user?.full_name || 'Student'}</strong>
            <span>
              {verified ? (
                <em className="cc-db-id-verified">
                  <ShieldCheckIcon width={12} height={12} aria-hidden="true" /> Verified
                </em>
              ) : (
                <Link to="/verification" className="cc-db-id-pending">
                  Verify ID
                </Link>
              )}
            </span>
          </div>
          <Link to="/my-listings" className="cc-db-hero-mine" aria-label={`Your listings: ${myListings}`}>
            <b>{myListings}</b>
            <span>Mine</span>
          </Link>
        </div>

        <p className="cc-db-hero-foot">
          <ClockIcon width={13} height={13} aria-hidden="true" />
          {campusItems > 0
            ? 'New items posted by students today'
            : 'Your campus marketplace is ready'}
        </p>
      </div>
    </section>
  );
}
