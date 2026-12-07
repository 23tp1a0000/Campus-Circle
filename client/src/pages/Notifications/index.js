import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import NotificationItem, { TYPE_LABEL } from '../../components/notifications/NotificationItem';
import { EmptyState, ErrorState, LoadMore, LoginPrompt, isUnauthorized } from '../../components/marketplace/Feedback';
import ConfirmDialog from '../../components/marketplace/ConfirmDialog';
import {
  deleteAllNotifications, deleteNotification, listNotifications, markAllNotificationsRead, markNotificationRead,
} from '../../services/notificationService';
import { useAuth } from '../../context/AuthContext';
import { useBadges } from '../../context/BadgeContext';
import { getErrorMessage } from '../../utils/apiError';
import { groupByDay, notificationTarget } from '../../utils/notificationRoutes';
import useDocumentTitle from '../../components/common/useDocumentTitle';
import '../../components/marketplace/marketplace.css';
import '../../components/notifications/notifications.css';

const LIMIT = 20;

export default function Notifications() {
  const { isAuthenticated } = useAuth();
  const { refresh } = useBadges();
  const navigate = useNavigate();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [typeFilter, setTypeFilter] = useState('');
  useDocumentTitle('Notifications');
  const [state, setState] = useState({ items: [], total: 0, unread: 0, loading: true, more: false, error: null });
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState('');
  const [markingAll, setMarkingAll] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const req = useRef(0);

  const load = useCallback(async (append = false, offset = 0) => {
    const id = ++req.current;
    setState((s) => ({ ...s, loading: !append, more: append, error: null }));
    try {
      const data = await listNotifications({ unread_only: unreadOnly, limit: LIMIT, offset });
      if (id !== req.current) return;
      setState((s) => ({
        items: append ? [...s.items, ...data.items.filter((n) => !s.items.some((o) => o.id === n.id))] : data.items,
        total: data.total, unread: data.unread, loading: false, more: false, error: null,
      }));
    } catch (error) { if (id === req.current) setState((s) => ({ ...s, loading: false, more: false, error })); }
  }, [unreadOnly]);

  useEffect(() => { if (isAuthenticated) load(false, 0); }, [isAuthenticated, load]);

  if (!isAuthenticated) return <div className="cc-ui-page"><LoginPrompt title="Sign in to see your notifications" /></div>;

  const markLocal = (id) => setState((s) => ({
    ...s,
    items: unreadOnly ? s.items.filter((n) => n.id !== id) : s.items.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
    unread: Math.max(0, s.unread - 1), total: unreadOnly ? Math.max(0, s.total - 1) : s.total,
  }));

  const markRead = async (n) => {
    if (n.is_read) return true;
    setBusyId(n.id); setNotice('');
    try { await markNotificationRead(n.id); markLocal(n.id); refresh(); return true; }
    catch (err) { setNotice(getErrorMessage(err)); return false; } finally { setBusyId(null); }
  };
  const open = async (n) => {
    const ok = await markRead(n);
    if (!ok) return;
    navigate(notificationTarget(n));
  };
  const markAll = async () => {
    setMarkingAll(true); setNotice('');
    try {
      await markAllNotificationsRead();
      setState((s) => ({ ...s, items: unreadOnly ? [] : s.items.map((n) => ({ ...n, is_read: true })), unread: 0, total: unreadOnly ? 0 : s.total }));
      refresh();
    } catch (err) { setNotice(getErrorMessage(err)); } finally { setMarkingAll(false); }
  };

  const removeLocal = (notification) => setState((s) => ({
    ...s,
    items: s.items.filter((n) => n.id !== notification.id),
    total: Math.max(0, s.total - 1),
    unread: Math.max(0, s.unread - (notification.is_read ? 0 : 1)),
  }));
  const removeOne = async (notification) => {
    setBusyId(notification.id); setNotice('');
    try {
      await deleteNotification(notification.id);
      removeLocal(notification);
      refresh();
    } catch (err) { setNotice(getErrorMessage(err)); } finally { setBusyId(null); }
  };
  const removeAll = async () => {
    setDeletingAll(true); setNotice('');
    try {
      await deleteAllNotifications();
      setState((s) => ({ ...s, items: [], total: 0, unread: 0 }));
      setConfirmDeleteAll(false);
      refresh();
    } catch (err) { setNotice(getErrorMessage(err)); } finally { setDeletingAll(false); }
  };

  const visible = typeFilter ? state.items.filter((n) => n.type === typeFilter) : state.items;

  return (
    <div className="cc-ui-page mk-page mk-narrow">
      <header className="cc-ui-head">
        <div><span className="cc-ui-eyebrow">Inbox</span><h1>Notifications</h1><p aria-live="polite">{state.unread > 0 ? `${state.unread} unread` : 'You’re all caught up.'}</p></div>
        <div className="nt-page-actions">
          <button type="button" className="cc-ui-btn ghost sm" onClick={markAll} disabled={markingAll || deletingAll || Boolean(busyId) || state.unread === 0}>{markingAll ? 'Marking…' : 'Mark all read'}</button>
          <button type="button" className="cc-ui-btn ghost sm" onClick={() => setConfirmDeleteAll(true)} disabled={deletingAll || markingAll || Boolean(busyId) || state.total === 0}>Delete all</button>
        </div>
      </header>
      <div className="cc-ui-tabs" role="tablist" aria-label="Notification filter">
        <button type="button" role="tab" aria-selected={!unreadOnly} className="cc-ui-tab" onClick={() => setUnreadOnly(false)}>All</button>
        <button type="button" role="tab" aria-selected={unreadOnly} className="cc-ui-tab" onClick={() => setUnreadOnly(true)}>Unread{state.unread > 0 && <span className="cc-ui-badge">{state.unread}</span>}</button>
      </div>
      <div className="nt-filters" role="group" aria-label="Filter by type">
        {[['', 'All types'], ...Object.entries(TYPE_LABEL)].map(([v, l]) => (
          <button key={v || 'all'} type="button" className="cc-ui-pill-btn" aria-pressed={typeFilter === v} onClick={() => setTypeFilter(v)}>{l}</button>
        ))}
      </div>
      <div aria-live="polite">{notice && <div className="cc-ui-alert error" role="alert">{notice}</div>}</div>

      {state.loading ? (
        <div role="status" aria-label="Loading notifications">{[0, 1, 2, 3].map((i) => <div key={i} className="cc-ui-skeleton nt-skel" />)}</div>
      ) : state.error ? (
        isUnauthorized(state.error) ? <LoginPrompt title="Your session has expired" /> : <ErrorState error={state.error} onRetry={() => load(false, 0)} title="Couldn't load notifications" />
      ) : visible.length === 0 ? (
        <EmptyState title={unreadOnly ? 'No unread notifications' : 'No notifications yet'} action={unreadOnly ? <button type="button" className="cc-ui-btn ghost" onClick={() => setUnreadOnly(false)}>Show all</button> : <Link to="/marketplace" className="cc-ui-btn">Explore marketplace</Link>}>
          {unreadOnly ? 'Everything has been read.' : 'Messages and report updates will show up here.'}
        </EmptyState>
      ) : (
        <>
          {groupByDay(visible).map(([label, list]) => (
            <section key={label} className="nt-group" aria-label={label}>
              <h2>{label}</h2>
              <ul className="nt-list">
                {list.map((n) => <NotificationItem key={n.id} n={n} busy={Boolean(busyId) || deletingAll || markingAll} onOpen={open} onMarkRead={markRead} onDelete={removeOne} />)}
              </ul>
            </section>
          ))}
          <LoadMore hasMore={state.items.length < state.total} loading={state.more} shown={state.items.length} total={state.total} onClick={() => load(true, state.items.length)} />
        </>
      )}
      <ConfirmDialog
        open={confirmDeleteAll}
        title="Delete all notifications?"
        message="This permanently removes every notification from your account."
        confirmLabel="Delete all"
        danger
        busy={deletingAll}
        onConfirm={removeAll}
        onCancel={() => setConfirmDeleteAll(false)}
      />
    </div>
  );
}
