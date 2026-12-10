import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellOffIcon, MoreIcon, SearchIcon, TrashIcon, XIcon } from '../icons';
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
  const [openMenuId, setOpenMenuId] = useState(null);
  const [menuPlacement, setMenuPlacement] = useState('below');
  const menuRef = useRef(null);
  const menuTriggerRef = useRef(null);
  const listBodyRef = useRef(null);

  useLayoutEffect(() => {
    if (openMenuId === null || !menuRef.current || !menuTriggerRef.current) return undefined;

    const triggerRect = menuTriggerRef.current.getBoundingClientRect();
    const menuRect = menuRef.current.getBoundingClientRect();
    const listRect = listBodyRef.current?.getBoundingClientRect();
    const lowerEdge = Math.min(window.innerHeight, listRect?.bottom ?? window.innerHeight);
    const upperEdge = Math.max(0, listRect?.top ?? 0);
    const spaceBelow = lowerEdge - triggerRect.bottom;
    const spaceAbove = triggerRect.top - upperEdge;
    setMenuPlacement(spaceBelow < menuRect.height + 8 && spaceAbove > spaceBelow ? 'above' : 'below');
    menuRef.current.querySelector('[role="menuitem"]')?.focus({ preventScroll: true });
    return undefined;
  }, [openMenuId]);

  useEffect(() => {
    if (openMenuId === null) return undefined;
    const onPointerDown = (event) => {
      if (menuRef.current?.contains(event.target) || menuTriggerRef.current?.contains(event.target)) return;
      setOpenMenuId(null);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setOpenMenuId(null);
        menuTriggerRef.current?.focus({ preventScroll: true });
        return;
      }
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const items = [...(menuRef.current?.querySelectorAll('[role="menuitem"]:not(:disabled)') || [])];
      if (!items.length) return;
      event.preventDefault();
      const current = items.indexOf(document.activeElement);
      const next = event.key === 'ArrowDown'
        ? (current + 1) % items.length
        : (current - 1 + items.length) % items.length;
      items[next].focus();
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenuId]);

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

  useEffect(() => {
    if (loading || (openMenuId !== null && !shown.some((conversation) => conversation.id === openMenuId))) {
      setOpenMenuId(null);
    }
  }, [loading, openMenuId, shown]);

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
      <div className="cc-chat-listbody" ref={listBodyRef}>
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
                  className={`cc-conv${c.id === activeId ? ' is-active' : ''}${c.unread_count ? ' is-unread' : ''}${openMenuId === c.id ? ' has-open-menu' : ''}`}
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
                  <div className="cc-conv-menu" onClick={(event) => event.stopPropagation()}>
                    <button
                      ref={openMenuId === c.id ? menuTriggerRef : null}
                      type="button"
                      className="cc-conv-options-trigger"
                      aria-label={`Actions for ${c.other_user.full_name}`}
                      aria-haspopup="menu"
                      aria-expanded={openMenuId === c.id}
                      aria-controls={openMenuId === c.id ? `conversation-menu-${c.id}` : undefined}
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        setMenuPlacement('below');
                        setOpenMenuId((current) => (current === c.id ? null : c.id));
                      }}
                    >
                      <MoreIcon width={18} height={18} aria-hidden="true" />
                    </button>
                    {openMenuId === c.id && (
                      <div
                        ref={menuRef}
                        id={`conversation-menu-${c.id}`}
                        className={`cc-conv-options-popover${menuPlacement === 'above' ? ' is-above' : ''}`}
                        role="menu"
                        aria-label={`Conversation actions for ${c.other_user.full_name}`}
                        onClick={(event) => event.stopPropagation()}
                      >
                        <button
                          type="button"
                          role="menuitem"
                          className="cc-conv-options-item"
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            setOpenMenuId(null);
                            onToggleMute?.(c);
                            menuTriggerRef.current?.focus({ preventScroll: true });
                          }}
                        >
                          <BellOffIcon width={16} height={16} aria-hidden="true" />
                          {c.is_muted ? 'Unmute' : 'Mute'}
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          className="cc-conv-options-item is-danger"
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            setOpenMenuId(null);
                            onDelete?.(c);
                          }}
                        >
                          <TrashIcon width={16} height={16} aria-hidden="true" />
                          Delete chat
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
