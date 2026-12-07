import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useBadges } from '../../context/BadgeContext';
import { useToast } from '../../components/common/Toast';
import useDocumentTitle from '../../components/common/useDocumentTitle';
import { Avatar } from '../../components/chat/ConversationList';
import { LogOutIcon } from '../../components/icons';
import { getNotificationPreferences, updateNotificationPreferences } from '../../services/userService';
import { listBlockedUsers, unblockUser } from '../../services/chatService';
import { getErrorMessage } from '../../utils/apiError';
import './settings.css';

const DEFAULTS = {
  email_notifications: true,
  message_notifications: true,
  offer_notifications: true,
  social_notifications: true,
  marketing_notifications: false,
};

const ROWS = [
  { key: 'email_notifications', label: 'Email notifications', hint: 'Receive important updates by email.' },
  { key: 'message_notifications', label: 'Messages', hint: 'Alerts when someone sends you a message.' },
  { key: 'offer_notifications', label: 'Offers and updates', hint: 'Activity on your listings and offers.' },
  { key: 'social_notifications', label: 'Community activity', hint: 'Saves, follows and other campus activity.' },
  { key: 'marketing_notifications', label: 'Marketing and campus news', hint: 'Occasional product news and tips.' },
];

const SECTIONS = [['notifications', 'Notifications'], ['account', 'Account'], ['blocked', 'Blocked users'], ['privacy', 'Privacy & safety']];

export default function Settings() {
  const { logout, currentUser } = useAuth();
  const { refresh } = useBadges();
  const toast = useToast();
  const navigate = useNavigate();
  useDocumentTitle('Settings');
  const [prefs, setPrefs] = useState(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [savingKey, setSavingKey] = useState(null);
  const [blocked, setBlocked] = useState({ items: [], loading: true, error: false });
  const [unblocking, setUnblocking] = useState(null);
  const [active, setActive] = useState('notifications');
  const alive = useRef(true);

  const loadPrefs = useCallback(() => {
    setLoaded(false); setLoadError(false);
    getNotificationPreferences()
      .then((data) => alive.current && setPrefs({ ...DEFAULTS, ...data }))
      .catch(() => alive.current && setLoadError(true))
      .finally(() => alive.current && setLoaded(true));
  }, []);
  const loadBlocked = useCallback(() => {
    setBlocked((b) => ({ ...b, loading: true, error: false }));
    listBlockedUsers()
      .then((items) => alive.current && setBlocked({ items, loading: false, error: false }))
      .catch(() => alive.current && setBlocked({ items: [], loading: false, error: true }));
  }, []);

  useEffect(() => { alive.current = true; loadPrefs(); loadBlocked(); return () => { alive.current = false; }; }, [loadPrefs, loadBlocked]);

  // Highlight the section nearest the top while scrolling.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id.replace('st-sec-', '')); });
    }, { rootMargin: '-20% 0px -70% 0px' });
    SECTIONS.forEach(([id]) => { const el = document.getElementById(`st-sec-${id}`); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, [loaded]);

  // Each toggle persists immediately; on failure the switch snaps back.
  const toggle = async (key) => {
    if (savingKey) return;
    const next = !prefs[key];
    setPrefs((p) => ({ ...p, [key]: next }));
    setSavingKey(key);
    try {
      const saved = await updateNotificationPreferences({ [key]: next });
      setPrefs((p) => ({ ...p, ...saved }));
      toast.success('Preference saved');
    } catch (error) {
      setPrefs((p) => ({ ...p, [key]: !next }));
      toast.error(getErrorMessage(error, 'Settings could not be saved.'));
    } finally { setSavingKey(null); }
  };

  const doUnblock = async (u) => {
    setUnblocking(u.id);
    try {
      await unblockUser(u.id);
      setBlocked((b) => ({ ...b, items: b.items.filter((x) => x.id !== u.id) }));
      toast.success(`Unblocked ${u.full_name}`);
      refresh();
    } catch (err) { toast.error(getErrorMessage(err, 'Couldn’t unblock.')); } finally { setUnblocking(null); }
  };

  const go = (id) => { setActive(id); document.getElementById(`st-sec-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const handleLogout = async () => { await logout(); navigate('/login'); };

  return (
    <div className="cc-ui-page st-page">
      <header className="cc-ui-head">
        <div><span className="cc-ui-eyebrow">Settings</span><h1>Account &amp; preferences</h1><p>Control how CampusCircle keeps you informed.</p></div>
      </header>

      <div className="st-layout">
        <nav className="st-nav" aria-label="Settings sections">
          {SECTIONS.map(([id, label]) => (
            <button key={id} type="button" className={active === id ? 'is-active' : ''} aria-current={active === id ? 'true' : undefined} onClick={() => go(id)}>{label}</button>
          ))}
        </nav>

        <div className="st-main">
          <section id="st-sec-notifications" className="cc-ui-card st-card" aria-labelledby="st-h-notifications">
            <div className="st-card-head"><div><h2 id="st-h-notifications">Notifications</h2><p>Changes are saved automatically.</p></div></div>
            {!loaded ? <div className="cc-ui-skeleton" style={{ height: 220 }} aria-busy="true" />
              : loadError ? <div className="cc-ui-alert error" role="alert">Unable to load your notification settings. <button type="button" className="cc-ui-btn ghost sm" onClick={loadPrefs}>Retry</button></div>
              : (
                <ul className="st-list">
                  {ROWS.map(({ key, label, hint }) => (
                    <li className="st-row" key={key}>
                      <div><strong id={`st-${key}`}>{label}</strong><small>{hint}</small></div>
                      <label className="st-switch">
                        <input type="checkbox" role="switch" checked={Boolean(prefs[key])} onChange={() => toggle(key)} disabled={savingKey !== null} aria-labelledby={`st-${key}`} />
                        <span aria-hidden="true" />
                      </label>
                    </li>
                  ))}
                </ul>
              )}
          </section>

          {currentUser && (
            <section id="st-sec-account" className="cc-ui-card st-card" aria-labelledby="st-h-account">
              <div className="st-card-head"><div><h2 id="st-h-account">Account</h2><p>Edit your name, photo and details on your profile.</p></div><Link to="/profile" className="cc-ui-btn sm ghost">Edit profile</Link></div>
              <dl className="st-account">
                <div><dt>Name</dt><dd>{currentUser.full_name}</dd></div>
                <div><dt>Username</dt><dd>@{currentUser.username}</dd></div>
                <div><dt>Phone</dt><dd>{currentUser.phone}</dd></div>
                <div><dt>Email</dt><dd>{currentUser.email || 'Not added'}</dd></div>
              </dl>
            </section>
          )}

          <section id="st-sec-blocked" className="cc-ui-card st-card" aria-labelledby="st-h-blocked">
            <div className="st-card-head"><div><h2 id="st-h-blocked">Blocked users</h2><p>Blocked people can’t message you. You can unblock them any time.</p></div></div>
            {blocked.loading ? <div className="cc-ui-skeleton" style={{ height: 64 }} aria-busy="true" />
              : blocked.error ? <div className="cc-ui-alert error" role="alert">Couldn’t load blocked users. <button type="button" className="cc-ui-btn ghost sm" onClick={loadBlocked}>Retry</button></div>
              : blocked.items.length === 0 ? <p className="cc-ui-hint">You haven’t blocked anyone.</p>
              : (
                <ul className="st-list">
                  {blocked.items.map((u) => (
                    <li key={u.id} className="st-row">
                      <div className="st-person"><Avatar person={u} /><strong>{u.full_name}</strong></div>
                      <button type="button" className="cc-ui-btn ghost sm" disabled={unblocking === u.id} onClick={() => doUnblock(u)}>{unblocking === u.id ? 'Unblocking…' : 'Unblock'}</button>
                    </li>
                  ))}
                </ul>
              )}
          </section>

          <section id="st-sec-privacy" className="cc-ui-card st-card" aria-labelledby="st-h-privacy">
            <div className="st-card-head"><div><h2 id="st-h-privacy">Privacy &amp; safety</h2><p>Keep personal information private and meet in public, campus-visible places.</p></div></div>
            <div className="st-links">
              <Link to="/safety-center" className="cc-ui-btn sm ghost">Safety center</Link>
              <Link to="/profile/verification" className="cc-ui-btn sm ghost">ID verification</Link>
              <Link to="/privacy" className="cc-ui-btn sm ghost">Privacy policy</Link>
              <Link to="/report-an-issue" className="cc-ui-btn sm ghost">Report an issue</Link>
              <button type="button" className="cc-ui-btn sm danger" onClick={handleLogout}><LogOutIcon width={15} height={15} aria-hidden="true" /> Log out</button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
