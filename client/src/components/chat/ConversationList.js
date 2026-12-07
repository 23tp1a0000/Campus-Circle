import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ActionMenu from '../common/ActionMenu';
import { BellOffIcon, SearchIcon, TrashIcon, XIcon } from '../icons';
import { formatRelativeTime } from '../../utils/formatters';
import { initials, mediaUrl } from '../../utils/media';
import { lastMessageLine } from '../../utils/chat';

export function Avatar({ person, size }) {
  return (
    <span className="cc-ui-avatar" style={size ? { width: size, height: size } : undefined}>
      {person?.profile_image_url ? <img src={mediaUrl(person.profile_image_url)} alt="" /> : initials(person?.full_name)}
    </span>
  );
}

export default function ConversationList({ conversations, activeId, loading, error, onRetry, myId, onDelete, onToggleMute }) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('all');

  const unreadTotal = useMemo(() => conversations.filter((c) => c.unread_count > 0).length, [conversations]);
  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return conversations.filter((c) => {
      if (tab === 'unread' && !c.unread_count) return false;
      if (!needle) return true;
      return c.other_user.full_name.toLowerCase().includes(needle) || (c.listing?.title || '').toLowerCase().includes(needle);
    });
  }, [conversations, query, tab]);

  const header = (
    <div className="cc-chat-listhead">
      <div className="cc-ui-searchfield">
        <SearchIcon width={16} height={16} aria-hidden="true" />
        <label htmlFor="cc-conv-search" className="mk-sr">Search conversations</label>
        <input id="cc-conv-search" type="search" className="cc-ui-input" placeholder="Search chats" value={query} onChange={(e) => setQuery(e.target.value)} />
        {query && <button type="button" className="cc-ui-iconbtn" aria-label="Clear search" onClick={() => setQuery('')}><XIcon width={14} height={14} aria-hidden="true" /></button>}
      </div>
      <div className="cc-ui-tabs" role="tablist" aria-label="Filter conversations">
        <button type="button" role="tab" aria-selected={tab === 'all'} className="cc-ui-tab" onClick={() => setTab('all')}>All</button>
        <button type="button" role="tab" aria-selected={tab === 'unread'} className="cc-ui-tab" onClick={() => setTab('unread')}>
          Unread{unreadTotal > 0 && <span className="cc-ui-badge">{unreadTotal}</span>}
        </button>
      </div>
    </div>
  );

  if (loading) {
    return <div className="mk-conv-skel" role="status" aria-label="Loading conversations">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="cc-ui-skeleton" style={{ height: 64 }} />)}</div>;
  }
  if (error && !conversations.length) {
    return <div className="cc-ui-alert error" role="alert">Couldn’t load conversations. <button type="button" className="cc-ui-btn ghost sm" onClick={onRetry}>Retry</button></div>;
  }
  if (!conversations.length) {
    return (
      <div className="cc-ui-empty mk-empty">
        <h3>No conversations yet</h3>
        <p>Open a listing and tap “Message seller” to start chatting.</p>
        <Link className="cc-ui-btn" to="/marketplace">Browse marketplace</Link>
      </div>
    );
  }

  return (
    <>
      {header}
      {shown.length === 0 ? (
        <p className="cc-ui-hint cc-chat-noresult">{tab === 'unread' && !query ? 'You’re all caught up.' : 'No chats match your search.'}</p>
      ) : (
        <ul className="mk-convs" aria-label="Conversations">
          {shown.map((c) => {
            const line = lastMessageLine(c, myId);
            return (
              <li key={c.id} className="cc-conv-li">
                <Link to={`/messages/${c.id}`} className={`mk-conv${c.id === activeId ? ' is-active' : ''}${c.unread_count ? ' is-unread' : ''}`} aria-current={c.id === activeId ? 'page' : undefined}>
                  <Avatar person={c.other_user} />
                  <span className="mk-conv-body">
                    <span className="mk-conv-top">
                      <strong>{c.other_user.full_name}</strong>
                      {c.is_muted && <BellOffIcon width={13} height={13} className="cc-conv-muted" aria-label="Muted" />}
                      <small>{formatRelativeTime(c.last_message?.created_at || c.updated_at)}</small>
                    </span>
                    {c.listing && <span className="mk-conv-listing">{c.listing.title}</span>}
                    <span className={`mk-conv-last${line.italic ? ' is-italic' : ''}`}>{line.text}</span>
                  </span>
                  {c.unread_count > 0 && !c.is_muted && <span className="cc-ui-dot" aria-label={`${c.unread_count} unread`} />}
                  {c.unread_count > 0 && c.is_muted && <span className="cc-ui-badge muted" aria-label={`${c.unread_count} unread`}>{c.unread_count > 99 ? '99+' : c.unread_count}</span>}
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
    </>
  );
}
