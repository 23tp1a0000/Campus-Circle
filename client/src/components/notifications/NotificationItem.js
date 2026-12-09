import { useState } from 'react';
import { formatRelativeTime } from '../../utils/formatters';
import { initials, mediaUrl } from '../../utils/media';
import { TrashIcon, CheckCircleIcon, XIcon, ImageIcon } from '../icons';
import { formatPrice } from '../../utils/formatters';
import './notifications.css';

const paths = {
  new_message: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  listing_favorited: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z',
  report_update: 'M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7',
  default: 'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
};

export const TYPE_LABEL = {
  new_message: 'Message',
  listing_favorited: 'Saved your item',
  report_update: 'Report update',
};

export const TYPE_ICON_BG = {
  new_message: 't-new_message',
  listing_favorited: 't-listing_favorited',
  report_update: 't-report_update',
};

export function NotificationIcon({ type, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[type] || paths.default} />
    </svg>
  );
}

/**
 * One notification row.
 *
 * The whole row is the target, but "mark read" and "delete" must not be nested
 * buttons inside it (that is invalid HTML and unreachable by keyboard), so the
 * primary action is a button that stretches under the row and the two controls
 * sit above it on their own layer.
 */
export default function NotificationItem({ n, busy, onOpen, onMarkRead, onDelete }) {
  const label = TYPE_LABEL[n.type] || 'Notification';
  const product = n.listing;
  // Stored media can outlive the file behind it; fall back to the type icon
  // rather than showing a broken-image glyph.
  const [avatarBroken, setAvatarBroken] = useState(false);
  const [thumbBroken, setThumbBroken] = useState(false);
  const showAvatar = n.actor?.profile_image_url && !avatarBroken;
  const showThumb = product?.primary_image_url && !thumbBroken;

  return (
    <li className={`nt-row${n.is_read ? '' : ' is-unread'}`}>
      <button
        type="button"
        className="nt-row-hit"
        onClick={() => onOpen(n)}
        disabled={busy}
        aria-label={`${n.is_read ? '' : 'Unread: '}${n.message || label}`}
      />

      <span className={`nt-row-icon ${TYPE_ICON_BG[n.type] || ''}`}>
        {showAvatar
          ? <img src={mediaUrl(n.actor.profile_image_url)} alt="" onError={() => setAvatarBroken(true)} />
          : n.actor
            ? <b>{initials(n.actor.full_name)}</b>
            : <NotificationIcon type={n.type} size={17} />}
        <i className="nt-row-badge"><NotificationIcon type={n.type} size={10} /></i>
      </span>

      <span className="nt-row-body">
        <span className="nt-row-text" title={n.message || label}>{n.message || label}</span>
        <span className="nt-row-meta">
          <span className={`nt-chip t-${n.type}`}>{label}</span>
          <span className="nt-row-dot" aria-hidden="true">·</span>
          {formatRelativeTime(n.created_at)}
        </span>
      </span>

      {product && (
        <span className="nt-row-product" title={product.title}>
          <span className="nt-row-thumb">
            {showThumb
              ? <img src={mediaUrl(product.primary_image_url)} alt="" loading="lazy" onError={() => setThumbBroken(true)} />
              : <ImageIcon width={14} height={14} aria-hidden="true" />}
          </span>
          <span className="nt-row-price">{formatPrice(product.price)}</span>
        </span>
      )}

      <span className="nt-row-controls">
        {!n.is_read && (
          <button
            type="button" className="nt-ctl" disabled={busy}
            onClick={() => onMarkRead(n)}
            aria-label={`Mark “${n.message || label}” as read`} title="Mark as read"
          >
            <CheckCircleIcon width={15} height={15} aria-hidden="true" />
          </button>
        )}
        <button
          type="button" className="nt-ctl is-danger" disabled={busy}
          onClick={() => onDelete(n)}
          aria-label={`Delete “${n.message || label}”`} title="Delete"
        >
          <TrashIcon width={15} height={15} aria-hidden="true" />
        </button>
        {!n.is_read && <span className="nt-unread-mark" aria-hidden="true" />}
      </span>
    </li>
  );
}

/** Collapse notices that the user has dismissed. */
export function NoticeBar({ text, onDismiss, tone = 'error' }) {
  if (!text) return null;
  return (
    <div className={`nt-notice ${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <span>{text}</span>
      <button type="button" onClick={onDismiss} aria-label="Dismiss"><XIcon width={13} height={13} aria-hidden="true" /></button>
    </div>
  );
}
