import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { NotificationIcon } from '../components/notifications/NotificationItem';
import { BellIcon, CheckDoubleIcon } from '../components/icons';
import { listNotifications, markAllNotificationsRead, markNotificationRead } from '../services/notificationService';
import { useBadges } from '../context/BadgeContext';
import { useToast } from '../components/common/Toast';
import { formatRelativeTime } from '../utils/formatters';
import { initials, mediaUrl } from '../utils/media';
import { getErrorMessage } from '../utils/apiError';
import { notificationTarget } from '../utils/notificationRoutes';

export default function NotificationsPreview({ close }) {
  const { notifications: unread, refresh } = useBadges();
  const toast = useToast();
  const navigate = useNavigate();
  const [state, setState] = useState({ items: [], loading: true, error: null });
  const [marking, setMarking] = useState(false);
  const alive = useRef(true);

  const load = useCallback(async (silent = false) => {
    if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await listNotifications({ limit: 6 });
      if (alive.current) setState({ items: data.items, loading: false, error: null });
    } catch (error) {
      if (alive.current) setState((s) => ({ items: silent ? s.items : [], loading: false, error: silent ? s.error : error }));
    }
  }, []);

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { load(false); }, [load]);
  useEffect(() => { if (!state.loading) load(true); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unread]);
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(true); }, 20000);
    return () => clearInterval(t);
  }, [load]);

  const openItem = async (n) => {
    if (!n.is_read) {
      try { await markNotificationRead(n.id); refresh(); } catch (err) { toast.error(getErrorMessage(err)); return; }
    }
    close();
    navigate(notificationTarget(n));
  };

  const markAll = async () => {
    setMarking(true);
    try {
      await markAllNotificationsRead();
      setState((s) => ({ ...s, items: s.items.map((n) => ({ ...n, is_read: true })) }));
      refresh();
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setMarking(false); }
  };

  const hasUnread = state.items.some((n) => !n.is_read);

  return (
    <>
      <div className="cc-sh-pop-head">
        <h2>Notifications</h2>
        <button type="button" className="cc-sh-pop-link" onClick={markAll} disabled={marking || (!hasUnread && unread === 0)}>
          <CheckDoubleIcon width={15} height={15} aria-hidden="true" /> {marking ? 'Marking…' : 'Mark all read'}
        </button>
      </div>
      <div className="cc-sh-pop-body">
        {state.loading ? (
          <div role="status" aria-label="Loading notifications" className="cc-sh-pop-skel">
            {[0, 1, 2].map((i) => <div key={i} className="cc-ui-skeleton" style={{ height: 58 }} />)}
          </div>
        ) : state.error ? (
          <div className="cc-sh-pop-state" role="alert">
            <p>Couldn’t load notifications.</p>
            <button type="button" className="cc-ui-btn ghost sm" onClick={() => load(false)}>Try again</button>
          </div>
        ) : state.items.length === 0 ? (
          <div className="cc-sh-pop-state">
            <span className="cc-ui-empty-art" style={{ width: 56, height: 56, borderRadius: 18 }}><BellIcon width={24} height={24} aria-hidden="true" /></span>
            <p>You’re all caught up.<br />Messages, saves and report updates show up here.</p>
          </div>
        ) : (
          <ul className="cc-sh-pop-list">
            {state.items.map((n) => (
              <li key={n.id}>
                <button type="button" className={`cc-sh-pop-item${n.is_read ? '' : ' is-unread'}`} onClick={() => openItem(n)}>
                  <span className={`cc-notif-chip t-${n.type}`}>
                    {n.actor?.profile_image_url ? <img src={mediaUrl(n.actor.profile_image_url)} alt="" /> : n.actor ? <b>{initials(n.actor.full_name)}</b> : <NotificationIcon type={n.type} />}
                    <i className="cc-notif-chip-badge"><NotificationIcon type={n.type} /></i>
                  </span>
                  <span className="cc-sh-pop-text">
                    <span className="cc-sh-pop-line is-wrap">{!n.is_read && <span className="cc-visually-hidden">Unread. </span>}{n.message || 'Notification'}</span>
                    <small className="cc-sh-pop-sub">{formatRelativeTime(n.created_at)}</small>
                  </span>
                  {!n.is_read && <span className="cc-ui-dot" aria-hidden="true" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Link to="/notifications" className="cc-sh-pop-foot" onClick={() => close()}>View all notifications</Link>
    </>
  );
}
