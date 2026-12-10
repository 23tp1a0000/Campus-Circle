import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { BellOffIcon, XIcon, ChevronRightIcon, ShieldCheckIcon, ClockIcon, TagIcon, FlagIcon, BanIcon, TrashIcon, ImageIcon } from '../icons';
import { mediaUrl } from '../../utils/media';
import { getConversationInfo } from '../../services/chatService';
import StudentReportModal from '../profile/StudentReportModal';

const when = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : null);
const dayLong = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : null);

/**
 * The right rail: who you are talking to, what you have shared, and the
 * controls that end a conversation safely.
 *
 * Shared media is loaded from its own endpoint rather than being derived from
 * the messages already on screen — the thread only keeps a window of recent
 * messages, so deriving it would silently miss older photos.
 */
export default function ChatInfoPanel({ conversationId, summary, onClose, onToggleMute, onToggleBlock, onDeleteChat, onOpenMedia }) {
  const [info, setInfo] = useState(null);
  const [state, setState] = useState({ loading: true, error: null });
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    setState({ loading: true, error: null });
    getConversationInfo(conversationId)
      .then((data) => { if (alive) { setInfo(data); setState({ loading: false, error: null }); } })
      .catch((error) => { if (alive) setState({ loading: false, error }); });
    return () => { alive = false; };
  }, [conversationId]);

  const person = info?.other_user || summary?.other_user;
  // Live state from the parent conversation, which the mute/block actions patch.
  // The panel's own `info` is a one-shot snapshot and would go stale.
  const muted = Boolean(summary?.is_muted ?? info?.is_muted);
  const blocked = Boolean(summary?.is_blocked_by_me ?? info?.is_blocked_by_me);
  const media = info?.shared_media || [];
  const photos = media.filter((m) => m.message_type === 'IMAGE');
  const voices = media.filter((m) => m.message_type !== 'IMAGE');

  return (
    <>
    <aside className="cc-info" aria-label="Conversation info">
      <div className="cc-info-head">
        <h2>Details</h2>
        <button type="button" className="cc-info-close" onClick={onClose} aria-label="Close details">
          <XIcon width={16} height={16} aria-hidden="true" />
        </button>
      </div>

      <div className="cc-info-scroll">
        <div className="cc-info-person">
          <span className="cc-info-avatar" style={{ background: 'linear-gradient(135deg,#8b5cf6,#6366f1)' }}>
            {person?.profile_image_url
              ? <img src={mediaUrl(person.profile_image_url)} alt="" />
              : <span>{person?.full_name?.split(' ').map((p) => p[0]).slice(0, 2).join('') || '?'}</span>}
          </span>
          <h3>{person?.full_name || '—'}</h3>
          {info?.college_name && <p className="cc-info-college">{info.college_name}</p>}
          <div className="cc-info-badges">
            {person?.is_verified && (
              <span className="is-ok"><ShieldCheckIcon width={12} height={12} aria-hidden="true" /> Verified</span>
            )}
            {muted && (
              <span><BellOffIcon width={12} height={12} aria-hidden="true" /> Muted</span>
            )}
          </div>
          <Link className="cc-info-profile" to={`/users/${person?.id}`}>
            View profile <ChevronRightIcon width={13} height={13} aria-hidden="true" />
          </Link>
        </div>

        <div className="cc-info-block">
          <div className="cc-info-blockhead"><h4>Chat</h4></div>
          {state.loading ? (
            <div className="cc-info-stats">{[0, 1, 2, 3].map((i) => <div key={i} className="cc-ui-skeleton" style={{ height: 42 }} />)}</div>
          ) : (
            <div className="cc-info-stats">
              <div><b>{info?.message_count ?? 0}</b><em>messages</em></div>
              <div><b>{info?.my_messages ?? 0}</b><em>from you</em></div>
              <div><b>{info?.their_messages ?? 0}</b><em>from them</em></div>
              <div><b>{info?.shared_media_total ?? 0}</b><em>attachments</em></div>
            </div>
          )}
          {info?.first_message_at && (
            <p className="cc-info-since"><ClockIcon width={12} height={12} aria-hidden="true" /> Started {dayLong(info.first_message_at)}</p>
          )}
          {info?.member_since && (
            <p className="cc-info-since"><TagIcon width={12} height={12} aria-hidden="true" /> On CampusCircle since {when(info.member_since)}</p>
          )}
        </div>

        {info && (info.active_listings > 0 || info.listings_sold > 0) && (
          <div className="cc-info-block">
            <div className="cc-info-blockhead"><h4>Seller activity</h4></div>
            <div className="cc-info-stats two">
              <div><b>{info.active_listings}</b><em>active listings</em></div>
              <div><b>{info.listings_sold}</b><em>sold</em></div>
            </div>
          </div>
        )}

        {summary?.listing && (
          <div className="cc-info-block">
            <div className="cc-info-blockhead"><h4>About</h4></div>
            <Link className="cc-info-item" to={`/listings/${summary.listing.id}`}>
              <span className="cc-info-thumb">
                {summary.listing.primary_image_url
                  ? <img src={mediaUrl(summary.listing.primary_image_url)} alt="" />
                  : <ImageIcon width={16} height={16} aria-hidden="true" />}
              </span>
              <span className="cc-info-itemtxt">
                <strong>{summary.listing.title}</strong>
                <small>{summary.listing.status?.toLowerCase()}</small>
              </span>
              <ChevronRightIcon width={14} height={14} aria-hidden="true" />
            </Link>
          </div>
        )}

        <div className="cc-info-block">
          <div className="cc-info-blockhead">
            <h4>Shared media</h4>
            {photos.length > 0 && <span className="cc-info-count">{info?.shared_media_total ?? photos.length}</span>}
          </div>
          {state.loading ? (
            <div className="cc-info-media">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="cc-ui-skeleton" style={{ aspectRatio: '1' }} />)}</div>
          ) : photos.length === 0 ? (
            <p className="cc-info-empty">Photos you exchange in this chat will appear here.</p>
          ) : (
            <div className="cc-info-media">
              {photos.slice(0, 6).map((m) => (
                <button key={m.id} type="button" onClick={() => onOpenMedia?.(m.media_url)} aria-label="Open shared photo">
                  <img src={mediaUrl(m.media_url)} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}
          {voices.length > 0 && <p className="cc-info-empty">{voices.length} voice note{voices.length === 1 ? '' : 's'} in this chat.</p>}
        </div>

        <div className="cc-info-block cc-info-actions">
          <button type="button" className="cc-info-action" onClick={() => onToggleMute?.(summary)}>
            <BellOffIcon width={15} height={15} aria-hidden="true" />
            {muted ? 'Unmute notifications' : 'Mute notifications'}
          </button>
          <button type="button" className="cc-info-action" onClick={() => onToggleBlock?.(summary)}>
            <BanIcon width={15} height={15} aria-hidden="true" />
            {blocked ? 'Unblock user' : 'Block user'}
          </button>
          <button type="button" className="cc-info-action" onClick={() => setReportOpen(true)} disabled={!person}>
            <FlagIcon width={15} height={15} aria-hidden="true" />
            Report user
          </button>
          <button type="button" className="cc-info-action is-danger" onClick={() => onDeleteChat?.(summary)}>
            <TrashIcon width={15} height={15} aria-hidden="true" />
            Delete chat
          </button>
        </div>
      </div>
    </aside>
    <StudentReportModal open={reportOpen && Boolean(person)} student={person} onClose={() => setReportOpen(false)} />
    </>
  );
}
