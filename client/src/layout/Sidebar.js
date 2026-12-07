import { forwardRef } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useDashboardData } from '../context/DashboardContext';
import { useBadges } from '../context/BadgeContext';
import { mediaUrl, initials } from '../utils/media';
import { NAV_GROUPS, isNavActive } from './navConfig';
import {
  AlertTriangleIcon, CheckCircleIcon, ChevronLeftIcon, ChevronRightIcon, ClockIcon, LogOutIcon, PlusIcon, ShoppingBagIcon,
} from '../components/icons';

function statusOf(user, current) {
  const s = current?.verification_status;
  if (user?.is_verified || s === 'VERIFIED') return { label: 'Verified student', Icon: CheckCircleIcon, cls: 'ok' };
  if (s === 'PENDING') return { label: 'Verification pending', Icon: ClockIcon, cls: 'warn' };
  return { label: 'Not verified', Icon: AlertTriangleIcon, cls: 'bad' };
}

const Sidebar = forwardRef(function Sidebar({ mobileOpen, onNavigate, collapsed, onToggleCollapsed }, ref) {
  const { logout, currentUser } = useAuth();
  const { data } = useDashboardData();
  const badges = useBadges();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const user = data?.user || currentUser;
  const status = statusOf(data?.user, currentUser);
  const StatusIcon = status.Icon;

  const handleLogout = async () => { await logout(); navigate('/login'); };

  return (
    <aside id="cc-sh-sidebar" ref={ref} className={`cc-sh-sidebar${mobileOpen ? ' is-open' : ''}${collapsed ? ' is-collapsed' : ''}`} aria-label="Sidebar">
      <div className="cc-sh-sidebar-top">
        <Link to="/dashboard" className="cc-sh-brand" onClick={onNavigate} aria-label="CampusCircle home">
          <span className="cc-sh-brand-mark" aria-hidden="true"><ShoppingBagIcon width={20} height={20} /></span>
          <span className="cc-sh-brand-name">CampusCircle</span>
        </Link>
        <button type="button" className="cc-sh-collapse" onClick={onToggleCollapsed} aria-pressed={collapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          {collapsed ? <ChevronRightIcon width={16} height={16} aria-hidden="true" /> : <ChevronLeftIcon width={16} height={16} aria-hidden="true" />}
        </button>
      </div>

      <Link to="/sell" className="cc-ui-btn cc-sh-sell" onClick={onNavigate} title="Sell an item">
        <PlusIcon width={17} height={17} aria-hidden="true" /> <span className="cc-sh-label">Sell an item</span>
      </Link>

      <nav className="cc-sh-nav" aria-label="Primary">
        {NAV_GROUPS.map((group) => (
          <div className="cc-sh-group" key={group.label} role="group" aria-label={group.label}>
            <span className="cc-sh-group-label" aria-hidden="true">{group.label}</span>
            {group.items.map((item) => {
              const { to, label, Icon, badge } = item;
              const count = badge ? badges[badge] : 0;
              const active = isNavActive(item, pathname);
              return (
                <NavLink
                  key={to}
                  to={to}
                  onClick={onNavigate}
                  title={collapsed ? label : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={`cc-sh-link${active ? ' is-active' : ''}`}
                >
                  <Icon width={19} height={19} aria-hidden="true" />
                  <span className="cc-sh-label">{label}</span>
                  {count > 0 && <span className="cc-ui-badge cc-sh-link-badge" aria-label={`${count} unread`}>{count > 99 ? '99+' : count}</span>}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="cc-sh-user">
        <Link to="/profile" className="cc-sh-user-main" onClick={onNavigate} title={collapsed ? user?.full_name || 'Your account' : undefined}>
          <span className="cc-ui-avatar">{user?.profile_image_url ? <img src={mediaUrl(user.profile_image_url)} alt="" /> : initials(user?.full_name)}</span>
          <span className="cc-sh-user-info cc-sh-label">
            <strong>{user?.full_name || 'Your account'}</strong>
            <span className={`cc-sh-status ${status.cls}`}><StatusIcon width={12} height={12} aria-hidden="true" /> {status.label}</span>
          </span>
        </Link>
        <button type="button" className="cc-sh-logout" onClick={handleLogout} aria-label="Log out" title="Log out">
          <LogOutIcon width={17} height={17} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
});

export default Sidebar;
