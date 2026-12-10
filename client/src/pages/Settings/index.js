import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/Toast';
import useDocumentTitle from '../../components/common/useDocumentTitle';
import { getNotificationPreferences } from '../../services/userService';
import { listMyBlocks } from '../../services/settingsService';
import { SettingsIcon, LoadingPanel } from './settingsComponents';
import NotificationsSection from './NotificationsSection';
import AccountSection from './AccountSection';
import BlockedUsersSection from './BlockedUsersSection';
import PrivacySafetySection from './PrivacySafetySection';
import './settings.css';
import './settings-workspace.css';

const DEFAULTS = { email_notifications:true, message_notifications:true, offer_notifications:true, social_notifications:true, marketing_notifications:false };
const TABS = [
  { id:'notifications', label:'Notifications', icon:'bell' },
  { id:'account', label:'Account & Identity', icon:'user' },
  { id:'blocked', label:'Blocked Users', icon:'block' },
  { id:'privacy', label:'Privacy & Safety', icon:'shield' },
];
const validTab = (value) => TABS.some((tab)=>tab.id === value) ? value : 'notifications';

export default function Settings() {
  const { currentUser, refreshCurrentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [active, setActive] = useState(()=>validTab(searchParams.get('tab')));
  const [preferences, setPreferences] = useState(null);
  const [preferencesError, setPreferencesError] = useState(false);
  const [blocked, setBlocked] = useState([]);
  const [blockedLoading, setBlockedLoading] = useState(true);
  const [blockedError, setBlockedError] = useState(false);
  const toast = useToast();
  useDocumentTitle('Account & preferences');

  const loadPreferences = useCallback(async () => {
    setPreferencesError(false);
    try { setPreferences({ ...DEFAULTS, ...await getNotificationPreferences() }); }
    catch { setPreferencesError(true); }
  }, []);
  const loadBlocked = useCallback(async () => {
    setBlockedLoading(true); setBlockedError(false);
    try { setBlocked(await listMyBlocks()); }
    catch { setBlockedError(true); }
    finally { setBlockedLoading(false); }
  }, []);

  useEffect(() => { loadPreferences(); loadBlocked(); }, [loadPreferences, loadBlocked]);
  useEffect(() => { const next = validTab(searchParams.get('tab')); if (next !== active) setActive(next); }, [searchParams, active]);
  const chooseTab = (id) => { setActive(id); const next = new URLSearchParams(searchParams); next.set('tab', id); setSearchParams(next, { replace:true }); };
  const updateUser = async () => { try { await refreshCurrentUser(); } catch { toast.error('Your profile is verified, but the details could not be refreshed.'); } };
  const nav = <nav className="settings-nav" aria-label="Settings sections" role="tablist">{TABS.map((tab)=><button key={tab.id} type="button" role="tab" aria-selected={active===tab.id} className={active===tab.id?'active':''} onClick={()=>chooseTab(tab.id)}><span className="settings-nav-icon"><SettingsIcon name={tab.icon}/></span>{tab.label}{tab.id==='blocked' && blocked.length>0 && <span className="settings-count" aria-label={`${blocked.length} blocked users`}>{blocked.length}</span>}</button>)}</nav>;
  let panel;
  if (active === 'notifications') panel = preferencesError ? <div className="settings-panel settings-load-error" role="alert">Unable to load notification preferences. <button className="settings-inline-link" type="button" onClick={loadPreferences}>Try again</button></div> : preferences ? <NotificationsSection initialPreferences={preferences} key={JSON.stringify(preferences)}/> : <LoadingPanel/>;
  if (active === 'account') panel = currentUser ? <AccountSection user={currentUser} onUserUpdated={updateUser}/> : <LoadingPanel/>;
  if (active === 'blocked') panel = <BlockedUsersSection users={blocked} setUsers={setBlocked} loading={blockedLoading} error={blockedError} reload={loadBlocked}/>;
  if (active === 'privacy') panel = currentUser ? <PrivacySafetySection user={currentUser}/> : <LoadingPanel/>;

  return <div className="settings-page">
    <header className="settings-heading"><p className="settings-eyebrow">Settings</p><h1>Account &amp; preferences</h1><p>Control notifications, account security, and campus privacy preferences.</p></header>
    <div className="settings-layout"><div className="settings-rail">{nav}</div><div className="settings-panel-wrap" role="tabpanel" key={active}>{panel}</div></div>
  </div>;
}
