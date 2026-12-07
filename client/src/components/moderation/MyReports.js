import { Link } from 'react-router-dom';
import { EmptyState, ErrorState } from '../marketplace/Feedback';
import { REPORT_REASONS, REPORT_STATUS_LABELS, REPORT_STATUS_TONE } from '../marketplace/constants';
import { formatRelativeTime } from '../../utils/formatters';

export const reasonLabel = (v) => REPORT_REASONS.find((r) => r.value === v)?.label || v;

export default function MyReports({ reports, loading, error, onRetry }) {
  if (loading) return <div className="cc-ui-skeleton" style={{ height: 120 }} role="status" aria-label="Loading your reports" />;
  if (error) return <ErrorState error={error} onRetry={onRetry} title="Couldn't load your reports" />;
  if (!reports?.length) return <EmptyState title="No reports filed">Reports you submit will appear here with their review status.</EmptyState>;
  return (
    <ul className="mk-reports">
      {reports.map((r) => (
        <li key={r.id} className="cc-ui-card mk-report-row">
          <div>
            <strong>{reasonLabel(r.reason)}</strong>
            <p className="cc-ui-hint">
              {r.listing_id ? <>Listing: <Link to={`/listings/${r.listing_id}`}>{r.listing_title || 'View listing'}</Link></> : r.reported_user_name ? `Student: ${r.reported_user_name}` : ''}
              {' · '}{formatRelativeTime(r.created_at)}
            </p>
            {r.description && <p className="mk-report-desc">{r.description}</p>}
          </div>
          <span className={`cc-ui-chip ${REPORT_STATUS_TONE[r.status]}`}>{REPORT_STATUS_LABELS[r.status] || r.status}</span>
        </li>
      ))}
    </ul>
  );
}
