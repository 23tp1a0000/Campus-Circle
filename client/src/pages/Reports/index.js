import { useState } from 'react';
import SmartBackButton from '../../components/common/SmartBackButton';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import ReportForm from '../../components/moderation/ReportForm';
import MyReports from '../../components/moderation/MyReports';
import AdminReports from '../../components/moderation/AdminReports';
import { LoginPrompt, isNotFound } from '../../components/marketplace/Feedback';
import { UUID_RE } from '../../components/marketplace/constants';
import useLoad from '../../components/marketplace/useLoad';
import { getListing } from '../../services/listingService';
import { myReports } from '../../services/reportService';
import { useAuth } from '../../context/AuthContext';
import '../../components/marketplace/marketplace.css';

// /listings/:id/report            -> report that listing
// /listings/user/report?user=<id> -> report a student
// Any of these also shows "my reports" (and the moderation queue for admins).
export default function Reports() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { isAuthenticated, currentUser } = useAuth();
  const listingId = UUID_RE.test(id || '') ? id : null;
  const userParam = params.get('user');
  const userId = !listingId && UUID_RE.test(userParam || '') ? userParam : null;
  const hasTarget = Boolean(listingId || userId);
  const [reportsKey, setReportsKey] = useState(0);

  const listing = useLoad(() => (isAuthenticated && listingId ? getListing(listingId) : Promise.resolve(null)), [listingId, isAuthenticated]);
  const mine = useLoad(() => (isAuthenticated ? myReports() : Promise.resolve([])), [isAuthenticated, reportsKey]);

  if (!isAuthenticated) return <div className="cc-ui-page"><LoginPrompt title="Sign in to file a report" /></div>;

  let target;
  if (listingId) {
    if (listing.loading) target = <div className="cc-ui-skeleton" style={{ height: 300 }} role="status" aria-label="Loading listing" />;
    else if (listing.error) target = <div className="cc-ui-alert error" role="alert">{isNotFound(listing.error) ? 'This listing is no longer available, so it can’t be reported.' : 'Couldn’t load this listing.'}</div>;
    else if (listing.data?.is_owner) target = <div className="cc-ui-alert error" role="alert">You can’t report your own listing.</div>;
    else if (listing.data) target = <ReportForm listingId={listingId} targetLabel={`${listing.data.title} (by ${listing.data.seller.full_name})`} backTo={`/listings/${listingId}`} onSubmitted={() => setReportsKey((k) => k + 1)} />;
  } else if (userId) {
    target = <ReportForm userId={userId} targetLabel="this student" backTo={`/users/${userId}`} onSubmitted={() => setReportsKey((k) => k + 1)} />;
  }

  return (
    <div className={`cc-ui-page mk-page${currentUser?.is_admin ? '' : ' mk-narrow'}`}>
      <header className="cc-ui-head">
        <div>
          {hasTarget && (
            <SmartBackButton
              fallback={listingId ? `/listings/${listingId}` : `/users/${userId}`}
              label="Back"
              ariaLabel={listingId ? 'Back to listing' : 'Back to student profile'}
            />
          )}
          <span className="cc-ui-eyebrow">Trust &amp; safety</span>
          <h1>{hasTarget ? 'Report a problem' : 'Reports'}</h1>
          <p>{hasTarget ? 'Tell us what’s wrong. Reports are reviewed by campus moderators.' : 'Track the reports you’ve filed. To report a listing, open it and choose “Report this listing”.'}</p>
        </div>
        <Link to="/safety-center" className="cc-ui-btn ghost sm">Safety tips</Link>
      </header>
      {target}
      <h2 className="mk-h2">My reports</h2>
      <MyReports reports={mine.data} loading={mine.loading} error={mine.error} onRetry={mine.reload} />
      {currentUser?.is_admin && <AdminReports />}
    </div>
  );
}
