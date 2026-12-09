import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Avatar } from '../components/chat/ConversationList';
import { BellOffIcon, MessageIcon } from '../components/icons';
import { listConversations } from '../services/chatService';
import { useAuth } from '../context/AuthContext';
import { useBadges } from '../context/BadgeContext';
import { formatRelativeTime } from '../utils/formatters';
import { lastMessageLine, sortConversations } from '../utils/chat';
import { allocateIdentities, identityVars } from '../utils/identity';

// Latest 5 conversations. Fetched when opened, then refreshed while open (the badge
// poll from BadgeContext changes `messages`, and a 20s timer covers the rest).
//
// Each row is tinted with that person's identity accent (see utils/identity) so two
// chats from different students are never a wall of identical white rows.
export default function MessagesPreview({ close }) {
  const { currentUser } = useAuth();
  const { messages: unread } = useBadges();
  const navigate = useNavigate();
  const [state, setState] = useState({ items: [], loading: true, error: null });
  const alive = useRef(true);

  const load = useCallback(async (silent = false) => {
    if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await listConversations();
      if (alive.current) setState({ items: sortConversations(data).slice(0, 5), loading: false, error: null });
    } catch (error) {
      if (alive.current) setState((s) => ({ items: silent ? s.items : [], loading: false, error: silent ? s.error : error }));
    }
  }, []);

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { load(false); }, [load]);
  useEffect(() => { if (!state.loading) load(true); /* badge count changed while open */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unread]);
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(true); }, 20000);
    return () => clearInterval(t);
  }, [load]);

  const open = (c) => { close(); navigate(`/messages/${c.id}`); };

  // One unique hue per person in this list, so no two rows share a rail colour.
  const slots = allocateIdentities(state.items.map((c) => c.other_user?.id));

  return (
    <>
      <div className="cc-sh-pop-head">
        <h2>Messages</h2>
        {unread > 0 && <span className="cc-sh-pop-headmeta">{unread} unread</span>}
      </div>
      <div className="cc-sh-pop-body">
        {state.loading ? (
          <div role="status" aria-label="Loading messages" className="cc-sh-pop-skel">
            {[0, 1, 2].map((i) => <div key={i} className="cc-ui-skeleton" style={{ height: 62 }} />)}
          </div>
        ) : state.error ? (
          <div className="cc-sh-pop-state" role="alert">
            <p>Couldn’t load your messages.</p>
            <button type="button" className="cc-ui-btn ghost sm" onClick={() => load(false)}>Try again</button>
          </div>
        ) : state.items.length === 0 ? (
          <div className="cc-sh-pop-state">
            <span className="cc-ui-empty-art" style={{ width: 56, height: 56, borderRadius: 18 }}><MessageIcon width={24} height={24} aria-hidden="true" /></span>
            <p>No conversations yet.<br />Message a seller from any listing.</p>
          </div>
        ) : (
          <ul className="cc-sh-pop-list">
            {state.items.map((c) => {
              const line = lastMessageLine(c, currentUser?.id);
              const who = c.other_user;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    className={`cc-sh-pop-item is-who${c.unread_count ? ' is-unread' : ''}`}
                    style={identityVars(who?.id, slots.get(who?.id))}
                    onClick={() => open(c)}
                  >
                    <span className="cc-sh-pop-rail" aria-hidden="true" />
                    <Avatar person={who} size={38} dot />
                    <span className="cc-sh-pop-text">
                      <span className="cc-sh-pop-top">
                        <strong className="cc-sh-pop-who">{who.full_name}</strong>
                        <small>{formatRelativeTime(c.last_message?.created_at || c.updated_at)}</small>
                      </span>
                      {c.listing && <span className="cc-sh-pop-sub">{c.listing.title}</span>}
                      <span className={`cc-sh-pop-line${line.italic ? ' is-italic' : ''}`}>{line.text}</span>
                    </span>
                    {c.is_muted && <BellOffIcon width={14} height={14} aria-label="Muted" className="cc-sh-pop-muted" />}
                    {c.unread_count > 0 && (
                      <span className="cc-sh-pop-count" aria-label={`${c.unread_count} unread`}>
                        {c.unread_count > 9 ? '9+' : c.unread_count}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <Link to="/messages" className="cc-sh-pop-foot" onClick={() => close()}>View all messages</Link>
    </>
  );
}
