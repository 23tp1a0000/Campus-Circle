import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ActionMenu from '../common/ActionMenu';
import { BellOffIcon, SearchIcon, TrashIcon, XIcon } from '../icons';
import { formatRelativeTime } from '../../utils/formatters';
import { initials, mediaUrl } from '../../utils/media';
import { lastMessageLine } from '../../utils/chat';
import { allocateIdentities, identityVars } from '../../utils/identity';

/* Same person, same colour, everywhere: the avatar falls back to the shared
   identity hue so the header preview and the inbox always agree. */
const ringFor = (id) => {
  const { '--id': accent } = identityVars(id);
  return `linear-gradient(135deg, ${accent}, ${accent.replace('46%', '58%')})`;
};

export function Avatar({ person, size = 46, dot = false, ring = false }) {
  const [broken, setBroken] = useState(false);
  const showImg = person?.profile_image_url && !broken;
  return (
    <span
      className={`cc-av${ring ? ' is-ringed' : ''}`}
      style={{ width: size, height: size, background: showImg ? undefined : ringFor(person?.id) }}
    >
      {showImg
        ? <img src={mediaUrl(person.profile_image_url)} alt="" onError={() => setBroken(true)} />
        : <span className="cc-av-txt" style={{ fontSize: Math.round(size / 2.9) }}>{initials(person?.full_name)}</span>}
      {dot && Boolean(person?.is_verified) && <i className="cc-av-dot" aria-label="Verified student" />}
    </span>
  );
}

/**
 * Inbox column.
 *
 * Three things a messaging inbox has to answer at a glance: who wrote, what
 * they said, and whether it is still unread. So the row is avatar + name +
 * relative time on one line, and the listing plus the message preview on the
 * next — with the unread count as a badge that survives a muted chat (muted
 * only silences notifications, it does not hide the count).
 */
export default function ConversationList({
  conversations, activeId, loading, error, onRetry, myId, onDelete, onToggleMute,
}) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('all');

  const unreadTotal = useMemo(() => conversations.filter((c) => c.unread_count > 0).length, [conversations]);
  const mutedTotal = useMemo(() => conversations.filter((c) => c.is_muted).length, [conversations]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return conversations.filter((c) => {
      if (tab === 'unread' && !c.unread_count) return false;
      if (tab === 'muted' && !c.is_muted) return false;
      if (!needle) return true;
      return (
        c.other_user.full_name.toLowerCase().includes(needle)
        || (c.listing?.title || '').toLowerCase().includes(needle)
      );
    });
  }, [conversations, query, tab]);

  // Unique hue per student within this list (see utils/identity).
  const slots = allocateIdentities(shown.map((c) => c.other_user?.id));

  const header = (
    <div className="cc-chat-listhead">
      <div className="cc-chat-listtitle">
        <h1>Messages</h1>
        {unreadTotal > 0 && <span className="cc-chat-pill">{unreadTotal} new</span>}
      </div>

      <div className="cc-ui-searchfield cc-chat-search">
        <SearchIcon width={16} height={16} aria-hidden="true" />
        <label htmlFor="cc-conv-search" className="mk-sr">Search conversations</label>
        <input
          id="cc-conv-search" type="search" className="cc-ui-input" placeholder="Search people or items"
          value={query} onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button type="button" className="cc-ui-iconbtn" aria-label="Clear search" onClick={() => setQuery('')}>
            <XIcon width={14} height={14} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="cc-chat-tabs" role="tablist" aria-label="Filter conversations">
        <button type="button" role="tab" aria-selected={tab === 'all'} onClick={() => setTab('all')}>
          All<span>{conversations.length}</span>
        </button>
        <button type="button" role="tab" aria-selected={tab === 'unread'} onClick={() => setTab('unread')}>
          Unread{unreadTotal > 0 && <span className="is-hot">{unreadTotal}</span>}
        </button>
        <button type="button" role="tab" aria-selected={tab === 'muted'} onClick={() => setTab('muted')}>
          Muted{mutedTotal > 0 && <span>{mutedTotal}</span>}
        </button>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="cc-chat-listbody" role="status" aria-label="Loading conversations">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="cc-conv-skel">
            <span className="cc-ui-skeleton" style={{ width: 46, height: 46, borderRadius: '50%' }} />
            <span className="cc-conv-skel-body">
              <span className="cc-ui-skeleton" style={{ height: 11, width: `${45 + (i % 3) * 12}%` }} />
              <span className="cc-ui-skeleton" style={{ height: 9, width: `${62 + (i % 4) * 8}%` }} />
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (error && !conversations.length) {
    return (
      <div className="cc-chat-listbody">
        <div className="cc-ui-alert error" role="alert">
          Couldn’t load conversations.{' '}
          <button type="button" className="cc-ui-btn ghost sm" onClick={onRetry}>Retry</button>
        </div>
      </div>
    );
  }

  if (!conversations.length) {
    return (
      <div className="cc-chat-listbody">
        <div className="cc-ui-empty mk-empty">
          <h3>No conversations yet</h3>
          <p>Open a listing and tap “Message seller” to start chatting.</p>
          <Link className="cc-ui-btn" to="/marketplace">Browse marketplace</Link>
        </div>
      </div>
    );
  }

  return (
    <>
      {header}
      <div className="cc-chat-listbody">
        {shown.length === 0 ? (
          <p className="cc-ui-hint cc-chat-noresult">
            {tab === 'unread' && !query ? 'You’re all caught up.' : 'No chats match your search.'}
          </p>
        ) : (
          <ul className="cc-convs" aria-label="Conversations">
            {shown.map((c) => {
              const line = lastMessageLine(c, myId);
              const mine = c.last_message?.sender_id === myId;
              return (
                <li
                  key={c.id}
                  className={`cc-conv${c.id === activeId ? ' is-active' : ''}${c.unread_count ? ' is-unread' : ''}`}
                  style={identityVars(c.other_user?.id, slots.get(c.other_user?.id))}
                >
                  <Link
                    to={`/messages/${c.id}`}
                    className="cc-conv-hit"
                    aria-current={c.id === activeId ? 'page' : undefined}
                  >
                    <Avatar person={c.other_user} size={38} dot />
                    <span className="cc-conv-body">
                      <span className="cc-conv-row1">
                        <strong>{c.other_user.full_name}</strong>
                        <small>{formatRelativeTime(c.last_message?.created_at || c.updated_at)}</small>
                      </span>
                      {c.listing && <span className="cc-conv-item">{c.listing.title}</span>}
                      <span className={`cc-conv-row2${line.italic ? ' is-italic' : ''}`}>
                        {mine && <em className="cc-conv-you">You:</em>}
                        <span className="cc-conv-snippet">{line.text}</span>
                        {c.is_muted && <BellOffIcon width={12} height={12} className="cc-conv-mute" aria-label="Muted" />}
                        {c.unread_count > 0 && (
                          <b className={`cc-conv-badge${c.is_muted ? ' is-muted' : ''}`}>
                            {c.unread_count > 99 ? '99+' : c.unread_count}
                          </b>
                        )}
                      </span>
                    </span>
                  </Link>
                  <ActionMenu className="cc-conv-menu" label={`Actions for ${c.other_user.full_name}`} items={[
                    { key: 'mute', label: c.is_muted ? 'Unmute' : 'Mute', icon: <BellOffIcon width={16} height={16} aria-hidden="true" />, onSelect: () => onToggleMute?.(c) },
                    { key: 'del', label: 'Delete chat', danger: true, icon: <TrashIcon width={16} height={16} aria-hidden="true" />, onSelect: () => onDelete?.(c) },
                  ]} />
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
