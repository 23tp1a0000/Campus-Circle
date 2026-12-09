import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ConversationList from '../../components/chat/ConversationList';
import MessageThread from '../../components/chat/MessageThread';
import ChatInfoPanel from '../../components/chat/ChatInfoPanel';
import ConfirmDialog from '../../components/marketplace/ConfirmDialog';
import { LoginPrompt } from '../../components/marketplace/Feedback';
import { useToast } from '../../components/common/Toast';
import useDocumentTitle from '../../components/common/useDocumentTitle';
import { Avatar } from '../../components/chat/ConversationList';
import {
  blockUser, deleteConversation, listConversations, muteConversation, unblockUser, unmuteConversation,
} from '../../services/chatService';
import { useAuth } from '../../context/AuthContext';
import { useBadges } from '../../context/BadgeContext';
import { getErrorMessage } from '../../utils/apiError';
import { lastMessageLine, sortConversations } from '../../utils/chat';
import { formatRelativeTime } from '../../utils/formatters';
import '../../components/chat/chat.css';

const LIST_POLL_MS = 8000;

export default function Chat() {
  const { conversationId } = useParams();
  const { isAuthenticated, currentUser } = useAuth();
  const { refresh } = useBadges();
  const toast = useToast();
  const navigate = useNavigate();
  const [convs, setConvs] = useState([]);
  const [state, setState] = useState({ loading: true, error: null });
  const [confirm, setConfirm] = useState(null); // { kind: 'delete' | 'block', conv }
  const [busy, setBusy] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const alive = useRef(true);
  useDocumentTitle('Messages');

  const load = useCallback(async (silent = false) => {
    if (!silent) setState({ loading: true, error: null });
    try {
      const data = await listConversations();
      if (!alive.current) return;
      setConvs(sortConversations(data));
      setState({ loading: false, error: null });
    } catch (error) { if (alive.current && !silent) setState({ loading: false, error }); }
  }, []);

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    load();
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(true); }, LIST_POLL_MS);
    return () => clearInterval(t);
  }, [isAuthenticated, load]);

  const unreadTotal = convs.reduce((sum, c) => sum + (c.unread_count || 0), 0);

  const onRead = useCallback((id) => setConvs((cs) => cs.map((c) => (c.id === id ? { ...c, unread_count: 0 } : c))), []);
  const onActivity = useCallback(() => load(true), [load]);
  const goBack = useCallback(() => navigate('/messages'), [navigate]);
  useEffect(() => { setShowInfo(false); }, [conversationId]);
  const patch = (id, p) => setConvs((cs) => cs.map((c) => (c.id === id ? { ...c, ...p } : c)));

  // ---- actions (optimistic, with rollback + toast) ----
  const toggleMute = useCallback(async (conv) => {
    const next = !conv.is_muted;
    patch(conv.id, { is_muted: next });
    try {
      await (next ? muteConversation(conv.id) : unmuteConversation(conv.id));
      toast.success(next ? 'Chat muted' : 'Chat unmuted');
      refresh();
    } catch (err) {
      patch(conv.id, { is_muted: !next });
      toast.error(getErrorMessage(err, 'Couldn’t update mute setting.'));
    }
  }, [toast, refresh]);

  const doBlockToggle = useCallback(async (conv, block) => {
    patch(conv.id, { is_blocked_by_me: block });
    try {
      await (block ? blockUser(conv.other_user.id) : unblockUser(conv.other_user.id));
      toast.success(block ? `Blocked ${conv.other_user.full_name}` : `Unblocked ${conv.other_user.full_name}`);
      load(true); refresh();
    } catch (err) {
      patch(conv.id, { is_blocked_by_me: !block });
      toast.error(getErrorMessage(err, 'Couldn’t update block.'));
    }
  }, [toast, refresh, load]);

  const toggleBlock = useCallback((conv) => {
    if (conv.is_blocked_by_me) doBlockToggle(conv, false); else setConfirm({ kind: 'block', conv });
  }, [doBlockToggle]);

  const runConfirm = async () => {
    if (!confirm) return;
    const { kind, conv } = confirm;
    setBusy(true);
    try {
      if (kind === 'block') {
        await doBlockToggle(conv, true);
      } else {
        const before = convs;
        setConvs((cs) => cs.filter((c) => c.id !== conv.id));
        try {
          await deleteConversation(conv.id);
          toast.success('Chat deleted');
          refresh();
          if (conv.id === conversationId) navigate('/messages', { replace: true });
        } catch (err) {
          setConvs(before);
          toast.error(getErrorMessage(err, 'Couldn’t delete the chat.'));
        }
      }
    } finally { setBusy(false); setConfirm(null); }
  };

  if (!isAuthenticated) return <div className="cc-ui-page"><LoginPrompt title="Sign in to read your messages" /></div>;
  const summary = convs.find((c) => c.id === conversationId);

  return (
    <div className="cc-ui-page cc-chatpage">
      <div className={`cc-chat${conversationId ? ' has-thread' : ''}${showInfo ? ' has-info' : ''}`}>
        <aside className="cc-chat-list" aria-label="Conversation list">
          <ConversationList
            conversations={convs} activeId={conversationId} loading={state.loading} error={state.error} onRetry={() => load()}
            myId={currentUser?.id} onDelete={(c) => setConfirm({ kind: 'delete', conv: c })} onToggleMute={toggleMute}
          />
        </aside>
        <section className="cc-chat-pane" aria-label="Conversation">
          {conversationId ? (
            <MessageThread
              key={conversationId} conversationId={conversationId} summary={summary}
              onBack={goBack} onRead={onRead} onActivity={onActivity}
              onToggleMute={toggleMute} onToggleBlock={toggleBlock} onDeleteChat={(c) => setConfirm({ kind: 'delete', conv: c })}
              onToggleInfo={() => setShowInfo((v) => !v)} infoOpen={showInfo}
            />
          ) : (
            <div className="cc-chat-empty">
              <div className="cc-chat-placeholder">
                <span className="cc-chat-placeholder-art" aria-hidden="true" />
                <h3>Your messages</h3>
                <p>Pick a conversation on the left to read and reply.</p>
                <Link className="cc-ui-btn" to="/marketplace">Browse marketplace</Link>
              </div>

              {/* The thread pane is the widest thing on this screen; instead of
                  leaving it blank, surface the inbox's own recent activity. */}
              {convs.length > 0 && (
                <section className="cc-chat-recent" aria-label="Recent conversations">
                  <div className="cc-chat-recent-head">
                    <h4>Pick up where you left off</h4>
                    <span>{unreadTotal > 0 ? `${unreadTotal} unread` : 'All caught up'}</span>
                  </div>
                  <ul>
                    {convs.slice(0, 4).map((c) => (
                      <li key={c.id}>
                        <Link to={`/messages/${c.id}`} className="cc-chat-recent-row">
                          <Avatar person={c.other_user} size={34} />
                          <span className="cc-chat-recent-body">
                            <strong>{c.other_user?.full_name || 'Student'}</strong>
                            <small>{lastMessageLine(c, currentUser?.id).text || 'No messages yet'}</small>
                          </span>
                          <small className="cc-chat-recent-time">{formatRelativeTime(c.last_message?.created_at || c.updated_at)}</small>
                          {c.unread_count > 0 && <em className="cc-chat-recent-dot" aria-label={`${c.unread_count} unread`}>{c.unread_count}</em>}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}
        </section>

        {conversationId && showInfo && summary && (
          <ChatInfoPanel
            conversationId={conversationId}
            summary={summary}
            onClose={() => setShowInfo(false)}
            onToggleMute={toggleMute}
            onToggleBlock={toggleBlock}
            onDeleteChat={(c) => setConfirm({ kind: 'delete', conv: c })}
          />
        )}
      </div>
      <ConfirmDialog
        open={Boolean(confirm)} danger busy={busy}
        title={confirm?.kind === 'block' ? `Block ${confirm?.conv.other_user.full_name}?` : 'Delete this chat?'}
        message={confirm?.kind === 'block'
          ? 'They won’t be able to message you. You can unblock them any time from Settings or this chat.'
          : 'It disappears from your inbox only. The other person keeps their copy, and the chat returns if either of you sends a new message.'}
        confirmLabel={confirm?.kind === 'block' ? 'Block' : 'Delete chat'}
        onConfirm={runConfirm} onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
