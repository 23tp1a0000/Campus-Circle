import { Link } from 'react-router-dom';
import { ArrowRightIcon, GridIcon, TagIcon, UserIcon } from '../icons';

export default function CampusStats({ stats }) {
  if (!stats.has_college) {
    return (
      <section className="cc-ui-card cc-db-side-card">
        <div className="cc-db-sec-head"><h2>Your campus</h2></div>
        <p className="cc-ui-hint">Complete your profile to join your campus community.</p>
        <Link to="/profile" className="cc-ui-btn sm ghost">Complete profile</Link>
      </section>
    );
  }
  return (
    <section className="cc-ui-card cc-db-side-card">
      <div className="cc-db-campus-heading">
        <span className="cc-db-campus-avatar" aria-hidden="true">
          <img src={`${import.meta.env.BASE_URL}dashboard-campus.jpg`} alt="" />
        </span>
        <strong>{stats.college_name}</strong>
      </div>
      <dl className="cc-db-campus">
        <div><dd><TagIcon width={15} height={15} aria-hidden="true" /> {stats.active_listings}</dd><dt>Active Listings</dt></div>
        <div><dd><UserIcon width={15} height={15} aria-hidden="true" /> {stats.students}</dd><dt>Students</dt></div>
        <div><dd><GridIcon width={15} height={15} aria-hidden="true" /> {stats.active_categories}</dd><dt>Categories</dt></div>
      </dl>
      {stats.is_verified_community && <span className="cc-db-campus-verified">Verified campus community</span>}
      <Link to="/marketplace" className="cc-db-campus-link">Explore Community <ArrowRightIcon width={15} height={15} aria-hidden="true" /></Link>
    </section>
  );
}
