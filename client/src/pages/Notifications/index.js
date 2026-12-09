import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import NotificationItem from '../../components/notifications/NotificationItem';
import useNotificationAlerts from '../../components/notifications/useNotificationAlerts';
import { EmptyState, ErrorState, LoginPrompt, isUnauthorized } from '../../components/marketplace/Feedback';
import ConfirmDialog from '../../components/marketplace/ConfirmDialog';
import {
  deleteAllNotifications, deleteNotification, listNotifications, markAllNotificationsRead, markNotificationRead,
} from '../../services/notificationService';
import { useAuth } from '../../context/AuthContext';
import { useBadges } from '../../context/BadgeContext';
import { useToast } from '../../components/common/Toast';
import { getErrorMessage } from '../../utils/apiError';
import { groupByDay, notificationTarget } from '../../utils/notificationRoutes';
import useDocumentTitle from '../../components/common/useDocumentTitle';
import {
  getSoundPrefs, setSoundPrefs, previewSound, SOUND_CHOICES,
  desktopSupported, desktopPermission, requestDesktopPermission,
} from '../../utils/notificationSound';
import {
  BellIcon, BellOffIcon, CheckCircleIcon, SearchIcon, TrashIcon, XIcon, VolumeIcon, ChevronRightIcon,
} from '../../components/icons';
import '../../components/notifications/notifications.css';

const LIMIT = 20;

const TABS = [
  { key: 'all', label: 'All', types: [] },
  { key: 'unread', label: 'Unread', unreadOnly: true },
  { key: 'new_message', label: 'Messages', types: ['new_message'] },
  { key: 'report_update', label: 'Reports', types: ['report_update'] },
];

export default function Notifications() {
  const { isAuthenticated } = useAuth();
  const { refresh } = useBadges();
  const toast = useToast();
  const navigate = useNavigate();
  useDocumentTitle('Notifications');

  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [state, setState] = useState({
    items: [], total: 0, unread: 0, counts: {}, loading: true, more: false, error: null,
  });
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState('');
  const [markingAll, setMarkingAll] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [prefs, setPrefs] = useState(getSoundPrefs);
  const [perm, setPerm] = useState(desktopPermission);
  const req = useRef(0);

  // Chime + OS notification when something new lands while the tab is hidden.
  useNotificationAlerts({ enabled: isAuthenticated });

  const activeTab = TABS.find((t) => t.key === tab) || TABS[0];

  const load = useCallback(async (append = false, offset = 0) => {
    const id = ++req.current;
    setState((s) => ({ ...s, loading: !append, more: append, error: null }));
    try {
      const data = await listNotifications({
        unread_only: Boolean(activeTab.unreadOnly),
        type: activeTab.types?.length ? activeTab.types : undefined,
        limit: LIMIT,
        offset,
      });
      if (id !== req.current) return;
      setState((s) => ({
        items: append ? [...s.items, ...data.items.filter((n) => !s.items.some((o) => o.id === n.id))] : data.items,
        total: data.total,
        unread: data.unread,
        counts: data.counts_by_type || {},
        loading: false,
        more: false,
        error: null,
      }));
    } catch (error) {
      if (id === req.current) setState((s) => ({ ...s, loading: false, more: false, error }));
    }
  }, [activeTab]);

  useEffect(() => { if (isAuthenticated) load(false, 0); }, [isAuthenticated, load]);

  // Keep the sound prefs in sync when changed from the settings popover here.
  const updatePrefs = (patch) => {
    const next = setSoundPrefs(patch);
    setPrefs(next);
  };

  const search = (list) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return list;
    return list.filter((n) => (n.message || '').toLowerCase().includes(needle)
      || (n.listing?.title || '').toLowerCase().includes(needle)
      || (n.actor?.full_name || '').toLowerCase().includes(needle));
  };

  if (!isAuthenticated) {
    return <div className="cc-ui-page"><LoginPrompt title="Sign in to see your notifications" /></div>;
  }

  const markLocal = (id) => setState((s) => ({
    ...s,
    items: activeTab.unreadOnly
      ? s.items.filter((n) => n.id !== id)
      : s.items.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
    unread: Math.max(0, s.unread - 1),
    total: activeTab.unreadOnly ? Math.max(0, s.total - 1) : s.total,
  }));

  const markRead = async (n) => {
    if (n.is_read) return true;
    setBusyId(n.id); setNotice('');
    try {
      await markNotificationRead(n.id);
      markLocal(n.id);
      refresh();
      return true;
    } catch (err) { setNotice(getErrorMessage(err)); return false; } finally { setBusyId(null); }
  };

  const open = async (n) => {
    const ok = await markRead(n);
    if (ok) navigate(notificationTarget(n));
  };

  const markAll = async () => {
    setMarkingAll(true); setNotice('');
    try {
      await markAllNotificationsRead();
      setState((s) => ({
        ...s,
        items: activeTab.unreadOnly ? [] : s.items.map((n) => ({ ...n, is_read: true })),
        unread: 0,
        total: activeTab.unreadOnly ? 0 : s.total,
        counts: {},
      }));
      toast?.success('All notifications marked as read');
      refresh();
    } catch (err) { setNotice(getErrorMessage(err)); } finally { setMarkingAll(false); }
  };

  const removeOne = async (notification) => {
    setBusyId(notification.id); setNotice('');
    try {
      await deleteNotification(notification.id);
      setState((s) => ({
        ...s,
        items: s.items.filter((n) => n.id !== notification.id),
        total: Math.max(0, s.total - 1),
        unread: Math.max(0, s.unread - (notification.is_read ? 0 : 1)),
      }));
      refresh();
    } catch (err) { setNotice(getErrorMessage(err)); } finally { setBusyId(null); }
  };

  const removeAll = async () => {
    setDeletingAll(true); setNotice('');
    try {
      await deleteAllNotifications();
      setState((s) => ({ ...s, items: [], total: 0, unread: 0, counts: {} }));
      setConfirmDeleteAll(false);
      toast?.success('All notifications cleared');
      refresh();
    } catch (err) { setNotice(getErrorMessage(err)); } finally { setDeletingAll(false); }
  };

  const enableDesktop = async () => {
    const result = await requestDesktopPermission();
    setPerm(result);
    if (result === 'granted') {
      updatePrefs({ desktopEnabled: true });
      toast?.success('Desktop notifications on');
    } else {
      updatePrefs({ desktopEnabled: false });
      toast?.error('Desktop notifications were blocked by the browser.');
    }
  };

  const visible = search(state.items);
  const busy = Boolean(busyId) || deletingAll || markingAll;
  const unreadCount = state.unread;

  return (
    <div className="cc-ui-page nt-page">
      <header className="nt-head">
        <div className="nt-head-left">
          <span className="nt-head-icon" aria-hidden="true"><BellIcon width={20} height={20} /></span>
          <div>
            <h1>Notifications</h1>
            <p aria-live="polite">
              {unreadCount > 0
                ? <><b>{unreadCount}</b> unread</>
                : 'You’re all caught up'}
            </p>
          </div>
        </div>

        <div className="nt-head-actions">
          <button
            type="button"
            className="nt-icon-btn"
            onClick={() => updatePrefs({ soundEnabled: !prefs.soundEnabled })}
            aria-pressed={prefs.soundEnabled}
            title={prefs.soundEnabled ? 'Mute notification sounds' : 'Unmute notification sounds'}
            aria-label={prefs.soundEnabled ? 'Mute notification sounds' : 'Unmute notification sounds'}
          >
            {prefs.soundEnabled ? <VolumeIcon width={17} height={17} aria-hidden="true" /> : <BellOffIcon width={17} height={17} aria-hidden="true" />}
          </button>
          <button
            type="button" className="nt-btn ghost" onClick={markAll}
            disabled={markingAll || busy || state.unread === 0}
          >
            <CheckCircleIcon width={15} height={15} aria-hidden="true" />
            {markingAll ? 'Marking…' : 'Mark all read'}
          </button>
          <button
            type="button" className="nt-btn ghost is-danger" onClick={() => setConfirmDeleteAll(true)}
            disabled={deletingAll || busy || state.total === 0}
          >
            <TrashIcon width={15} height={15} aria-hidden="true" />
            Clear all
          </button>
        </div>
      </header>

      {/* sound + desktop settings */}
      <section className="nt-settings" aria-label="Notification settings">
        <div className="nt-settings-row">
          <span className="nt-settings-label"><VolumeIcon width={14} height={14} aria-hidden="true" /> Sound</span>
          <div className="nt-sound-picker" role="group" aria-label="Notification sound">
            {SOUND_CHOICES.map((choice) => (
              <button
                key={choice.id}
                type="button"
                className={prefs.sound === choice.id ? 'is-on' : ''}
                aria-pressed={prefs.sound === choice.id}
                onClick={() => { updatePrefs({ sound: choice.id, soundEnabled: choice.id !== 'none' }); previewSound(choice.id); }}
              >
                {choice.label}
              </button>
            ))}
            <button
              type="button" className="nt-preview" onClick={() => previewSound(prefs.sound === 'none' ? 'chime' : prefs.sound)}
              aria-label="Preview the notification sound"
            >
              Preview
            </button>
          </div>
        </div>
        <label className="nt-volume">
          <span className="mk-sr">Notification volume</span>
          <input
            type="range" min="0" max="1" step="0.05"
            value={prefs.volume}
            onChange={(e) => updatePrefs({ volume: Number(e.target.value) })}
            onMouseUp={() => previewSound(prefs.sound)}
            onTouchEnd={() => previewSound(prefs.sound)}
            aria-label="Notification volume"
          />
          <b>{Math.round(prefs.volume * 100)}%</b>
        </label>
        <div className="nt-desktop">
          {!desktopSupported() ? (
            <span className="nt-desktop-note">Desktop alerts aren’t supported in this browser.</span>
          ) : perm === 'granted' ? (
            <label className="nt-switch">
              <input
                type="checkbox" checked={prefs.desktopEnabled}
                onChange={(e) => updatePrefs({ desktopEnabled: e.target.checked })}
              />
              <span className="nt-switch-track" aria-hidden="true"><span /></span>
              Desktop alerts
            </label>
          ) : (
            <button type="button" className="nt-btn ghost sm" onClick={enableDesktop} disabled={perm === 'denied'}>
              {perm === 'denied' ? 'Desktop alerts blocked in browser' : 'Enable desktop alerts'}
            </button>
          )}
        </div>
      </section>

      <div className="nt-toolbar">
        <div className="nt-tabs" role="tablist" aria-label="Filter notifications">
          {TABS.map((t) => {
            const count = t.unreadOnly ? state.unread : (t.types?.length ? (state.counts[t.types[0]] || 0) : 0);
            return (
              <button
                key={t.key} type="button" role="tab" aria-selected={tab === t.key}
                className="nt-tab"
                onClick={() => setTab(t.key)}
              >
                {t.label}
                {count > 0 && <span className="nt-tab-count">{count > 99 ? '99+' : count}</span>}
              </button>
            );
          })}
        </div>
        <div className="nt-search">
          <SearchIcon width={15} height={15} aria-hidden="true" />
          <label htmlFor="nt-search" className="mk-sr">Search notifications</label>
          <input
            id="nt-search" type="search" placeholder="Search" value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Clear search">
              <XIcon width={12} height={12} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div aria-live="polite">
        {notice && (
          <div className="nt-notice error" role="alert">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice('')} aria-label="Dismiss"><XIcon width={12} height={12} aria-hidden="true" /></button>
          </div>
        )}
      </div>

      <div className="nt-feed">
        {state.loading ? (
          <div role="status" aria-label="Loading notifications" className="nt-skel-list">
            {[0, 1, 2, 3, 4].map((i) => <div key={i} className="nt-skel" />)}
          </div>
        ) : state.error ? (
          isUnauthorized(state.error)
            ? <LoginPrompt title="Your session has expired" />
            : <ErrorState error={state.error} onRetry={() => load(false, 0)} title="Couldn't load notifications" />
        ) : visible.length === 0 ? (
          <div className="nt-empty-wrap">
            {query ? (
              <EmptyState
                title="No matches"
                action={<button type="button" className="nt-btn ghost" onClick={() => setQuery('')}>Clear search</button>}
              >
                Nothing matches “{query}”.
              </EmptyState>
            ) : activeTab.unreadOnly ? (
              <EmptyState
                title="Inbox zero"
                action={<button type="button" className="nt-btn ghost" onClick={() => setTab('all')}>Show all</button>}
              >
                Every notification has been read.
              </EmptyState>
            ) : (
              <EmptyState
                title="Nothing here yet"
                action={<Link to="/marketplace" className="nt-btn primary">Explore marketplace</Link>}
              >
                Messages, saves and report updates will land here.
              </EmptyState>
            )}
          </div>
        ) : (
          <>
            {groupByDay(visible).map(([label, list]) => (
              <section key={label} className="nt-group" aria-label={label}>
                <h2 className="nt-group-title">
                  <span>{label}</span>
                  <em>{list.length}</em>
                </h2>
                <ul className="nt-list">
                  {list.map((n) => (
                    <NotificationItem
                      key={n.id} n={n} busy={busy}
                      onOpen={open} onMarkRead={markRead} onDelete={removeOne}
                    />
                  ))}
                </ul>
              </section>
            ))}
            {state.items.length < state.total && (
              <button
                type="button" className="nt-loadmore" onClick={() => load(true, state.items.length)}
                disabled={state.more}
              >
                {state.more ? 'Loading…' : `Load ${Math.min(LIMIT, state.total - state.items.length)} more`}
                <ChevronRightIcon width={14} height={14} aria-hidden="true" />
              </button>
            )}
          </>
        )}
      </div>

      <ConfirmDialog
        open={confirmDeleteAll}
        title="Clear all notifications?"
        message="This permanently removes every notification from your account."
        confirmLabel="Clear all"
        danger
        busy={deletingAll}
        onConfirm={removeAll}
        onCancel={() => setConfirmDeleteAll(false)}
      />
    </div>
  );
}
