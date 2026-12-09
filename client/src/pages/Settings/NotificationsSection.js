import { useEffect, useRef, useState } from 'react';
import { updateNotificationPreferences } from '../../services/userService';
import { useToast } from '../../components/common/Toast';

const ROWS = [
  ['email_notifications', 'Email notifications', 'Receive important account and transaction digests by email.'],
  ['message_notifications', 'Direct messages', 'Instant alerts when a campus buyer or seller messages you.'],
  ['offer_notifications', 'Offers & listing updates', 'Price offers, item inquiries, and listing expiration reminders.'],
  ['social_notifications', 'Campus community activity', 'Saved item price drops, new followers, and campus activity.'],
  ['marketing_notifications', 'Product news & campus tips', 'Occasional feature updates and safe trading guides.'],
];

function ToggleSwitch({ checked, label, onChange, disabled }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} className="settings-switch" onClick={onChange} onKeyDown={(event) => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); onChange(); } }} disabled={disabled}/>;
}

export default function NotificationsSection({ initialPreferences }) {
  const [preferences, setPreferences] = useState(initialPreferences);
  const [saveState, setSaveState] = useState('saved');
  const [failed, setFailed] = useState(false);
  const toast = useToast();
  const timer = useRef(null);
  const seq = useRef(0);
  const saveQueue = useRef(Promise.resolve());
  const lastSaved = useRef(initialPreferences);
  useEffect(() => () => clearTimeout(timer.current), []);

  const toggle = (key) => {
    const next = { ...preferences, [key]: !preferences[key] };
    const requestId = ++seq.current;
    setPreferences(next);
    setFailed(false);
    setSaveState('saving');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      saveQueue.current = saveQueue.current.then(async () => {
        if (seq.current !== requestId) return;
        try {
          const saved = await updateNotificationPreferences(next);
          lastSaved.current = { ...lastSaved.current, ...saved };
          if (seq.current !== requestId) return;
          setPreferences((current) => ({ ...current, ...saved }));
          setSaveState('saved');
        } catch {
          if (seq.current !== requestId) return;
          setPreferences(lastSaved.current);
          setSaveState('saved');
          setFailed(true);
          toast.error("Couldn't save preference. Please try again.");
        }
      }).catch(() => {});
    }, 350);
  };

  return <section className="settings-panel" aria-labelledby="settings-notifications-title">
    <header className="settings-panel-head"><div><h2 id="settings-notifications-title">Notifications</h2><p>Choose which updates reach you. Your preferences save automatically.</p></div><span className={`settings-save ${saveState}`} aria-live="polite"><i className="settings-dot"/>{saveState === 'saving' ? 'Saving…' : failed ? 'Changes reverted' : 'All changes saved'}</span></header>
    <div className="settings-body">{ROWS.map(([key, label, description]) => <div className="settings-row" key={key}><div className="settings-row-copy"><strong>{label}</strong><p>{description}</p></div><ToggleSwitch checked={Boolean(preferences[key])} label={label} onChange={() => toggle(key)} disabled={false}/></div>)}</div>
  </section>;
}
