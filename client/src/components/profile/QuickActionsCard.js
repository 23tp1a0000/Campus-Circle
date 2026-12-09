import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PlusIcon, LayersIcon, HeartIcon, SettingsIcon, LogOutIcon, ChevronRightIcon, LifeBuoyIcon,
} from '../icons';
import { useAuth } from '../../context/AuthContext';
import ConfirmDialog from '../marketplace/ConfirmDialog';
import { useToast } from '../common/Toast';

const ROWS = [
  { to: '/sell', label: 'Sell an item', hint: 'Create a new listing', Icon: PlusIcon, primary: true },
  { to: '/my-listings', label: 'My listings', hint: 'Edit, renew and track your ads', Icon: LayersIcon },
  { to: '/favorites', label: 'Saved items', hint: 'Everything you have favorited', Icon: HeartIcon },
  { to: '/settings', label: 'Account settings', hint: 'Notifications and account', Icon: SettingsIcon },
  { to: '/help', label: 'Help & support', hint: 'Answers, or raise an issue', Icon: LifeBuoyIcon },
];

/**
 * Quick actions.
 *
 * Log out lives below a divider and only tints red on hover — it is a utility,
 * not a primary seller action, so it does not compete with "Sell an item".
 */
export default function QuickActionsCard() {
  const { logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const doLogout = async () => {
    setBusy(true);
    setError('');
    try {
      await logout();
      navigate('/login');
    } catch {
      setError('We could not sign you out. Check your connection and try again.');
      toast.error('Could not sign out.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="cc-pg-card cc-pg-quick" aria-label="Quick actions">
      <header className="cc-pg-card-head">
        <div><h2>Quick actions</h2></div>
      </header>

      <ul className="cc-pg-action-list">
        {ROWS.map(({ to, label, hint, Icon, primary }) => (
          <li key={to}>
            <Link to={to} className={`cc-pg-action${primary ? ' is-primary' : ''}`}>
              <span className="cc-pg-action-icon" aria-hidden="true"><Icon width={16} height={16} /></span>
              <span className="cc-pg-action-text">
                <strong>{label}</strong>
                <small>{hint}</small>
              </span>
              <ChevronRightIcon width={15} height={15} aria-hidden="true" className="cc-pg-action-chev" />
            </Link>
          </li>
        ))}
      </ul>

      <div className="cc-pg-divider" role="presentation" />

      <button type="button" className="cc-pg-action is-danger" onClick={() => setConfirming(true)}>
        <span className="cc-pg-action-icon" aria-hidden="true"><LogOutIcon width={16} height={16} /></span>
        <span className="cc-pg-action-text">
          <strong>Log out</strong>
          <small>Sign out of this device</small>
        </span>
      </button>

      <ConfirmDialog
        open={confirming}
        title="Log out of CampusCircle?"
        message="You will need your phone number and password to sign back in."
        confirmLabel="Log out"
        danger
        busy={busy}
        error={error}
        onConfirm={doLogout}
        onCancel={() => { if (!busy) { setConfirming(false); setError(''); } }}
      />
    </section>
  );
}
