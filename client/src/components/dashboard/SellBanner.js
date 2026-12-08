import { Link } from 'react-router-dom';
import { ArrowRightIcon, PlusIcon } from '../icons';
import { mediaUrl, initials } from '../../utils/media';

const QUAD = '/landing/film-quad.jpg';

/**
 * Slim editorial banner between the metric strip and the panels.
 *
 * Uses the campus film still rather than another product shot, so the page has
 * one human moment among the catalogue photography — and it gives new students
 * a single, obvious "list something" path that does not compete with browsing.
 */
export default function SellBanner() {
  return (
    <section className="cc-db-banner" aria-labelledby="cc-db-banner-title">
      <div className="cc-db-banner-media">
        <img src={QUAD} alt="" loading="lazy" decoding="async" />
      </div>
      <div className="cc-db-banner-copy">
        <h2 id="cc-db-banner-title">Got something you don&rsquo;t use?</h2>
        <p>Turn it into cash with students two doors away.</p>
      </div>
      <Link to="/sell" className="cc-db-banner-cta">
        <PlusIcon width={15} height={15} aria-hidden="true" />
        Sell an item
        <ArrowRightIcon width={14} height={14} aria-hidden="true" />
      </Link>
    </section>
  );
}

/** Compact "people on your campus" strip built from real sellers in featured. */
export function CampusPeople({ listings = [] }) {
  const sellers = [];
  const seen = new Set();
  listings.forEach((listing) => {
    const seller = listing.seller;
    if (!seller?.full_name || seen.has(seller.full_name)) return;
    seen.add(seller.full_name);
    sellers.push(seller);
  });
  if (sellers.length < 2) return null;

  return (
    <section className="cc-db-panel cc-db-people" aria-labelledby="cc-db-people-title">
      <div className="cc-db-panel-head">
        <h2 id="cc-db-people-title">Trading on campus</h2>
        <Link to="/marketplace" className="cc-db-panel-link">See all</Link>
      </div>
      <ul className="cc-db-people-list">
        {sellers.slice(0, 5).map((seller) => {
          const avatar = mediaUrl(seller.profile_image_url);
          return (
            <li key={seller.full_name}>
              <span className="cc-db-people-avatar">
                {avatar ? <img src={avatar} alt="" loading="lazy" /> : initials(seller.full_name)}
              </span>
              <span className="cc-db-people-name">{seller.full_name.split(/\s+/)[0]}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
