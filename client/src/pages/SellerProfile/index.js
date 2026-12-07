import { Link, useParams } from 'react-router-dom';
import ListingCard from '../../components/dashboard/ListingCard';
import { EmptyState, ErrorState, GridSkeleton, LoginPrompt, isNotFound, isUnauthorized } from '../../components/marketplace/Feedback';
import useLoad from '../../components/marketplace/useLoad';
import { getPublicProfile } from '../../services/listingService';
import { useAuth } from '../../context/AuthContext';
import { initials, mediaUrl } from '../../utils/media';
import '../../components/marketplace/marketplace.css';

const YEARS = { 1: '1st year', 2: '2nd year', 3: '3rd year', 4: '4th year', 5: '5th year' };

export default function SellerProfile() {
  const { id } = useParams();
  const { isAuthenticated, currentUser } = useAuth();
  const { data: p, error, loading, reload } = useLoad(() => (isAuthenticated ? getPublicProfile(id) : Promise.resolve(null)), [id, isAuthenticated]);

  if (!isAuthenticated) return <div className="cc-ui-page mk-narrow"><LoginPrompt title="Log in to view student profiles" /></div>;
  if (loading) return <div className="cc-ui-page"><div className="cc-ui-skeleton" style={{ height: 200, marginBottom: 20 }} role="status" aria-label="Loading profile" /><GridSkeleton count={4} /></div>;
  if (error) {
    return (
      <div className="cc-ui-page mk-narrow">
        {isNotFound(error) ? <EmptyState title="Student not found" action={<Link to="/marketplace" className="cc-ui-btn">Back to marketplace</Link>}>This profile doesn’t exist or isn’t on your campus.</EmptyState>
          : isUnauthorized(error) ? <LoginPrompt title="Your session has expired" /> : <ErrorState error={error} onRetry={reload} title="Couldn't load profile" />}
      </div>
    );
  }
  if (!p) return null;
  const isMe = currentUser?.id === p.id;
  const since = p.member_since ? new Date(p.member_since).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : null;
  const sub = [p.department_name, YEARS[p.year_of_study]].filter(Boolean).join(' · ');

  return (
    <div className="cc-ui-page mk-page">
      <section className="cc-ui-card mk-profile">
        <span className="cc-ui-avatar mk-profile-avatar">{p.profile_image_url ? <img src={mediaUrl(p.profile_image_url)} alt={`${p.full_name}'s profile photo`} /> : initials(p.full_name)}</span>
        <div className="mk-profile-body">
          <h1>{p.full_name} {p.is_verified && <span className="cc-ui-chip ok">✓ Verified student</span>}</h1>
          {p.college_name && <p className="mk-profile-college">{p.college_name}</p>}
          {sub && <p className="cc-ui-hint">{sub}</p>}
          {since && <p className="cc-ui-hint">Member since {since}</p>}
          {p.bio && <p className="mk-bio">{p.bio}</p>}
          <dl className="mk-stats">
            <div><dt>Active listings</dt><dd>{p.active_listings}</dd></div>
            <div><dt>Items sold</dt><dd>{p.sold_listings}</dd></div>
            {p.ratings_count > 0 && <div><dt>Rating</dt><dd>★ {p.rating_average?.toFixed(1)} <small>({p.ratings_count})</small></dd></div>}
          </dl>
        </div>
        {!isMe && <Link className="mk-report" to={`/listings/user/report?user=${p.id}`}>⚑ Report this student</Link>}
        {isMe && <Link className="cc-ui-btn ghost sm" to="/profile">Edit profile</Link>}
      </section>

      <h2 className="mk-h2">Active listings</h2>
      {p.listings.length === 0 ? (
        <EmptyState title="No active listings">{isMe ? 'List something to see it here.' : `${p.full_name.split(' ')[0]} isn’t selling anything right now.`}</EmptyState>
      ) : (
        <ul className="cc-ui-grid mk-grid">{p.listings.map((l) => <li key={l.id} className="mk-grid-item"><ListingCard listing={l} /></li>)}</ul>
      )}
    </div>
  );
}
