import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ListingCard from '../../components/dashboard/ListingCard';
import SmartBackButton from '../../components/common/SmartBackButton';
import StudentReportModal from '../../components/profile/StudentReportModal';
import { EmptyState, ErrorState, GridSkeleton, LoginPrompt, isNotFound, isUnauthorized } from '../../components/marketplace/Feedback';
import useLoad from '../../components/marketplace/useLoad';
import { useAuth } from '../../context/AuthContext';
import { CheckCircleIcon, FlagIcon, ShieldCheckIcon, SparkIcon } from '../../components/icons';
import { getPublicProfile } from '../../services/listingService';
import { initials, mediaUrl } from '../../utils/media';
import '../../components/marketplace/marketplace.css';
import './sellerProfile.css';

const YEARS = { 1: '1st year', 2: '2nd year', 3: '3rd year', 4: '4th year', 5: '5th year' };

function ProfileFooter() {
  return (
    <footer className="sp-profile-footer">
      <div className="sp-footer-tip">
        <span className="sp-footer-tip-icon" aria-hidden="true"><ShieldCheckIcon width={17} height={17} /></span>
        <div>
          <strong>Trade safely on campus</strong>
          <p>Meet in public places like the library or canteen, and inspect an item before you pay.</p>
        </div>
      </div>
      <nav className="sp-footer-links" aria-label="Marketplace safety links">
        <Link to="/safety-center">Trust &amp; Safety</Link>
        <Link to="/help">Help center</Link>
        <Link to="/marketplace">Browse marketplace</Link>
      </nav>
    </footer>
  );
}

export default function SellerProfile() {
  const { id } = useParams();
  const { isAuthenticated, currentUser } = useAuth();
  const { data: p, error, loading, reload } = useLoad(() => (isAuthenticated ? getPublicProfile(id) : Promise.resolve(null)), [id, isAuthenticated]);
  const [listingTab, setListingTab] = useState('active');
  const [reportOpen, setReportOpen] = useState(false);

  if (!isAuthenticated) return <div className="cc-ui-page mk-narrow"><LoginPrompt title="Log in to view student profiles" /></div>;
  if (loading) return <div className="cc-ui-page"><SmartBackButton fallback="/marketplace" label="Back" ariaLabel="Go back" /><div className="cc-ui-skeleton" style={{ height: 200, marginBottom: 20 }} role="status" aria-label="Loading profile" /><GridSkeleton count={4} /></div>;
  if (error) {
    return (
      <div className="cc-ui-page mk-narrow">
        {!isNotFound(error) && !isUnauthorized(error) && <SmartBackButton fallback="/marketplace" label="Back to marketplace" />}
        {isNotFound(error) ? <EmptyState title="Student not found" action={<Link to="/marketplace" className="cc-ui-btn">Back to marketplace</Link>}>This profile doesn’t exist or isn’t on your campus.</EmptyState>
          : isUnauthorized(error) ? <LoginPrompt title="Your session has expired" /> : <ErrorState error={error} onRetry={reload} title="Couldn't load profile" />}
      </div>
    );
  }
  if (!p) return null;

  const isMe = currentUser?.id === p.id;
  const since = p.member_since
    ? new Date(p.member_since).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
    : null;
  const sub = [p.college_name, p.department_name, YEARS[p.year_of_study]].filter(Boolean);
  const activeListings = p.listings || [];
  const pastListings = p.past_listings || [];
  const shownListings = listingTab === 'active' ? activeListings : pastListings;
  const studentFirstName = p.full_name?.trim().split(/\s+/)[0] || 'This student';
  const handleListingTabKeyDown = (event) => {
    const tabs = ['active', 'past'];
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? tabs[0]
      : event.key === 'End' ? tabs[tabs.length - 1]
        : tabs[(tabs.indexOf(listingTab) + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    setListingTab(next);
    document.getElementById(`sp-listing-tab-${next}`)?.focus();
  };

  return (
    <div className="cc-ui-page mk-page sp-profile-page">
      <SmartBackButton fallback="/marketplace" label="Back" ariaLabel="Go back" />
      <section className="sp-profile-hero" aria-labelledby="sp-profile-name">
        <div className="sp-profile-cover" aria-hidden="true" />
        {!isMe && (
          <div className="sp-profile-actions">
            <button type="button" className="sp-profile-report" onClick={() => setReportOpen(true)}>
              <FlagIcon width={14} height={14} /> Report this student
            </button>
          </div>
        )}
        {isMe && <div className="sp-profile-actions"><Link className="sp-profile-edit" to="/profile">Edit profile</Link></div>}

        <div className="sp-profile-main">
          <span className="sp-profile-avatar" role="img" aria-label={`${p.full_name}'s profile photo`}>
            {p.profile_image_url ? <img src={mediaUrl(p.profile_image_url)} alt="" /> : initials(p.full_name)}
          </span>
          <div className="sp-profile-identity">
            <div className="sp-profile-name-line">
              <h1 id="sp-profile-name" className="sp-profile-name">{p.full_name}</h1>
              {p.is_verified && <span className="sp-profile-verified"><CheckCircleIcon width={13} height={13} /> Verified student</span>}
            </div>
            <div className="sp-profile-subline">
              {sub.length > 0 && <span>{sub.join(' · ')}</span>}
              {since && <span>Campus member since {since}</span>}
            </div>
            {p.bio && <p className="sp-profile-bio">{p.bio}</p>}
          </div>
        </div>

        <dl className="sp-profile-kpis" aria-label="Student marketplace statistics">
          <div className="sp-profile-kpi"><dd>{p.active_listings ?? activeListings.length}</dd><dt>Active listings</dt></div>
          <div className="sp-profile-kpi"><dd>{p.sold_listings ?? pastListings.length}</dd><dt>Items sold</dt></div>
          <div className="sp-profile-kpi"><dd>{p.ratings_count > 0 ? <>{p.rating_average?.toFixed(1)} <small>({p.ratings_count} ratings)</small></> : since || '—'}</dd><dt>{p.ratings_count > 0 ? 'Student rating' : 'Campus member since'}</dt></div>
        </dl>
      </section>

      <section className="sp-listings-section" aria-labelledby="sp-listings-title">
        <div className="sp-listings-heading">
          <div>
            <h2 id="sp-listings-title">Marketplace activity</h2>
            <p>Browse current offers and items already sold by {studentFirstName}.</p>
          </div>
          <div className="sp-listing-tabs" role="tablist" aria-label="Student listings">
            <button id="sp-listing-tab-active" type="button" role="tab" aria-selected={listingTab === 'active'} aria-controls="sp-listing-panel" tabIndex={listingTab === 'active' ? 0 : -1} className="sp-listing-tab" onClick={() => setListingTab('active')} onKeyDown={handleListingTabKeyDown}>
              Active listings <span className="sp-listing-tab-count">{p.active_listings ?? activeListings.length}</span>
            </button>
            <button id="sp-listing-tab-past" type="button" role="tab" aria-selected={listingTab === 'past'} aria-controls="sp-listing-panel" tabIndex={listingTab === 'past' ? 0 : -1} className="sp-listing-tab" onClick={() => setListingTab('past')} onKeyDown={handleListingTabKeyDown}>
              Sold / Past <span className="sp-listing-tab-count">{p.sold_listings ?? pastListings.length}</span>
            </button>
          </div>
        </div>
        <div id="sp-listing-panel" role="tabpanel" aria-labelledby={`sp-listing-tab-${listingTab}`} tabIndex={0} aria-live="polite">
          {shownListings.length > 0 ? (
            <ul className="sp-listings-grid">
              {shownListings.map((listing) => <li key={listing.id}><ListingCard listing={listing} /></li>)}
            </ul>
          ) : (
            <div className="sp-profile-empty" role="status">
              <span className="sp-profile-empty-icon" aria-hidden="true"><SparkIcon width={19} height={19} /></span>
              <h3>{listingTab === 'active' ? 'No active listings right now' : 'No past listings yet'}</h3>
              <p>{listingTab === 'active'
                ? (isMe ? 'When you publish an item, it will appear here for your campus.' : `${studentFirstName} isn’t selling anything right now.`)
                : `${studentFirstName} hasn’t marked any listings as sold yet.`}</p>
            </div>
          )}
        </div>
      </section>

      <ProfileFooter />
      {!isMe && <StudentReportModal open={reportOpen} student={p} onClose={() => setReportOpen(false)} />}
    </div>
  );
}
