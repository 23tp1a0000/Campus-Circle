import { Link, useNavigate } from 'react-router-dom';
import { LayersIcon, HeartIcon, SettingsIcon, LogOutIcon, PlusIcon, ChevronRightIcon } from '../icons';
import { useAuth } from '../../context/AuthContext';

const ROWS = [
  { to: '/sell', label: 'Sell an item', hint: 'Create a new listing', Icon: PlusIcon },
  { to: '/my-listings', label: 'My listings', hint: 'View, edit and track your ads', Icon: LayersIcon },
  { to: '/favorites', label: 'Saved items', hint: 'Everything you’ve favorited', Icon: HeartIcon },
  { to: '/settings', label: 'Settings', hint: 'Notifications and account', Icon: SettingsIcon },
];

export default function ProfileQuickActions() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const handleLogout = async () => {
    if (!window.confirm('Log out of CampusCircle?')) return;
    await logout();
    navigate('/login');
  };
  return (
    <section className="cc-ui-card cc-pf-card" aria-label="Quick actions">
      <div className="cc-pf-card-head"><h2>Quick actions</h2></div>
      <ul className="cc-pf-actions">
        {ROWS.map(({ to, label, hint, Icon }) => (
          <li key={to}>
            <Link to={to} className="cc-pf-action">
              <span className="cc-pf-action-icon" aria-hidden="true"><Icon width={17} height={17} /></span>
              <span><strong>{label}</strong><small>{hint}</small></span>
              <ChevronRightIcon width={16} height={16} aria-hidden="true" />
            </Link>
          </li>
        ))}
        <li>
          <button type="button" className="cc-pf-action is-danger" onClick={handleLogout}>
            <span className="cc-pf-action-icon" aria-hidden="true"><LogOutIcon width={17} height={17} /></span>
            <span><strong>Log out</strong><small>Sign out of this device</small></span>
          </button>
        </li>
      </ul>
    </section>
  );
}
