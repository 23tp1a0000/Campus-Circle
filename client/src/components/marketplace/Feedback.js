import { Link, useLocation } from 'react-router-dom';
import { getErrorMessage, getStatus } from '../../utils/apiError';
import { InboxIcon } from '../icons';

export function EmptyState({ icon, title, children, action }) {
  return (
    <div className="cc-ui-empty mk-empty">
      <span className="cc-ui-empty-art" aria-hidden="true">{icon && typeof icon !== 'string' ? icon : <InboxIcon width={34} height={34} />}</span>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function StatusChip({ status }) {
  const labels = { ACTIVE: 'Active', RESERVED: 'Reserved', SOLD: 'Sold', DRAFT: 'Draft', EXPIRED: 'Expired', REMOVED: 'Removed' };
  const tone = { ACTIVE: 'ok', RESERVED: 'warn', SOLD: 'bad', REMOVED: 'bad' }[status] || '';
  return <span className={`cc-ui-chip ${tone}`}>{labels[status] || status}</span>;
}

export function ErrorState({ error, onRetry, title = 'Something went wrong' }) {
  return (
    <div className="cc-ui-alert error mk-error" role="alert">
      <strong>{title}</strong>
      <span>{getErrorMessage(error)}</span>
      {onRetry && <button type="button" className="cc-ui-btn ghost sm" onClick={onRetry}>Try again</button>}
    </div>
  );
}

// Shown when the API says the viewer is not signed in (or the session expired).
export function LoginPrompt({ title = 'Sign in to continue', children }) {
  const { pathname, search } = useLocation();
  const next = encodeURIComponent(pathname + search);
  return (
    <div className="cc-ui-card mk-login-prompt">
      <h2>{title}</h2>
      <p>{children || 'CampusCircle is a verified students-only marketplace. Sign in with your student account to continue.'}</p>
      <div className="mk-row">
        <Link className="cc-ui-btn" to={`/login?next=${next}`}>Log in</Link>
        <Link className="cc-ui-btn ghost" to="/signup">Create account</Link>
      </div>
    </div>
  );
}

export const isUnauthorized = (error) => getStatus(error) === 401;
export const isNotFound = (error) => getStatus(error) === 404;

export function GridSkeleton({ count = 8 }) {
  return (
    <div className="cc-ui-grid mk-grid" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="cc-ui-skeleton mk-card-skel" />
      ))}
    </div>
  );
}

export function LoadMore({ hasMore, loading, onClick, shown, total }) {
  if (!hasMore && !total) return null;
  return (
    <div className="mk-loadmore">
      {total != null && <p className="cc-ui-hint" aria-live="polite">Showing {shown} of {total}</p>}
      {hasMore && (
        <button type="button" className="cc-ui-btn ghost" onClick={onClick} disabled={loading}>
          {loading ? 'Loading…' : 'Load more'}
        </button>
      )}
    </div>
  );
}
