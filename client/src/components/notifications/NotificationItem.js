import { formatRelativeTime } from '../../utils/formatters';
import { initials, mediaUrl } from '../../utils/media';
import { TrashIcon } from '../icons';
import './notifications.css';

const paths = {
  new_message: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  listing_favorited: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z',
  report_update: 'M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7',
  default: 'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
};
export const TYPE_LABEL = { new_message: 'Message', report_update: 'Report update' };

export function NotificationIcon({ type }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[type] || paths.default} />
    </svg>
  );
}

export default function NotificationItem({ n, busy, onOpen, onMarkRead, onDelete }) {
  const label = TYPE_LABEL[n.type] || 'Notification';
  return (
    <li className={`nt-item${n.is_read ? '' : ' is-unread'}`}>
      <button type="button" className="nt-main" onClick={() => onOpen(n)} disabled={busy}>
        <span className="nt-icon">
          {n.actor?.profile_image_url
            ? <img src={mediaUrl(n.actor.profile_image_url)} alt="" />
            : n.actor ? <b>{initials(n.actor.full_name)}</b> : <NotificationIcon type={n.type} />}
          <i className="nt-typebadge"><NotificationIcon type={n.type} /></i>
        </span>
        <span className="nt-text">
          <span className="nt-msg">{!n.is_read && <span className="mk-sr">Unread. </span>}{n.message || label}</span>
          <span className="nt-meta"><span className={`nt-chip t-${n.type}`}>{label}</span>{formatRelativeTime(n.created_at)}</span>
        </span>
        {!n.is_read && <span className="cc-ui-dot" aria-hidden="true" />}
      </button>
      <div className="nt-actions">
        {!n.is_read && (
          <button type="button" className="cc-ui-btn ghost sm nt-markbtn" onClick={() => onMarkRead(n)} disabled={busy} aria-label={`Mark "${n.message || label}" as read`}>Mark read</button>
        )}
        <button type="button" className="nt-deletebtn" onClick={() => onDelete(n)} disabled={busy} aria-label={`Delete "${n.message || label}" notification`} title="Delete notification">
          <TrashIcon width={16} height={16} aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}
