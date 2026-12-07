import { forwardRef, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useDashboardData } from '../context/DashboardContext';
import { useBadges } from '../context/BadgeContext';
import { mediaUrl, initials } from '../utils/media';
import HeaderPopover from './HeaderPopover';
import MessagesPreview from './MessagesPreview';
import NotificationsPreview from './NotificationsPreview';
import {
  BellIcon, ChevronDownIcon, IdCardIcon, LogOutIcon, MapPinIcon, MenuIcon, MessageIcon, SearchIcon, SettingsIcon, ShoppingBagIcon,
} from '../components/icons';

function UserMenu({ user, open, onOpenChange }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const wrapRef = useRef(null);
  const btnRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    wrapRef.current?.querySelector('[role="menuitem"]')?.focus();
    const onDown = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) onOpenChange(false); };
    const onKey = (e) => {
      if (e.key === 'Escape') { onOpenChange(false); btnRef.current?.focus(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const items = Array.from(wrapRef.current.querySelectorAll('[role="menuitem"]'));
        const idx = items.indexOf(document.activeElement);
        const next = e.key === 'ArrowDown' ? (idx + 1) % items.length : (idx - 1 + items.length) % items.length;
        items[next]?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open, onOpenChange]);

  const go = (to) => { onOpenChange(false); navigate(to); };
  const handleLogout = async () => { onOpenChange(false); await logout(); navigate('/login'); };

  return (
    <div className="cc-sh-usermenu" ref={wrapRef}>
      <button ref={btnRef} type="button" className="cc-sh-userbtn" aria-haspopup="menu" aria-expanded={open} aria-label="Account menu" onClick={() => onOpenChange(!open)}>
        <span className="cc-ui-avatar cc-sh-avatar-sm">
          {user?.profile_image_url ? <img src={mediaUrl(user.profile_image_url)} alt="" /> : initials(user?.full_name)}
        </span>
        <ChevronDownIcon width={14} height={14} aria-hidden="true" />
      </button>
      {open && (
        <div className="cc-sh-menu cc-ui-menu" role="menu" aria-label="Account">
          <div className="cc-sh-menu-head"><strong>{user?.full_name || 'Your account'}</strong><span>{user?.college_name || 'Student'}</span></div>
          <button type="button" role="menuitem" onClick={() => go('/profile')}><IdCardIcon width={16} height={16} aria-hidden="true" /> Profile</button>
          <button type="button" role="menuitem" onClick={() => go('/settings')}><SettingsIcon width={16} height={16} aria-hidden="true" /> Settings</button>
          <hr />
          <button type="button" role="menuitem" className="is-danger" onClick={handleLogout}><LogOutIcon width={16} height={16} aria-hidden="true" /> Log out</button>
        </div>
      )}
    </div>
  );
}

const Header = forwardRef(function Header({ onToggleSidebar, navOpen }, toggleRef) {
  const { data } = useDashboardData();
  const { currentUser } = useAuth();
  const { messages, notifications } = useBadges();
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState(() => (location.pathname === '/search' ? new URLSearchParams(location.search).get('q') || '' : ''));
  const [menu, setMenu] = useState(null); // 'messages' | 'notifications' | 'user' | null — one at a time
  const [scrolled, setScrolled] = useState(false);
  const user = data?.user || currentUser;

  useEffect(() => { setMenu(null); }, [location.pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const setter = (name) => (value) => setMenu((cur) => (value ? name : cur === name ? null : cur));

  const handleSearch = (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header className={`cc-sh-header${scrolled ? ' is-scrolled' : ''}`}>
      <button ref={toggleRef} type="button" className="cc-sh-iconbtn cc-sh-menu-toggle" aria-label={navOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={Boolean(navOpen)} aria-controls="cc-sh-sidebar" onClick={onToggleSidebar}>
        <MenuIcon width={22} height={22} aria-hidden="true" />
      </button>

      <form className="cc-sh-search" role="search" onSubmit={handleSearch}>
        <SearchIcon width={18} height={18} aria-hidden="true" />
        <input type="search" placeholder="Search books, electronics, furniture…" aria-label="Search listings" value={query} onChange={(event) => setQuery(event.target.value)} />
      </form>

      <div className="cc-sh-actions">
        {data?.campus_stats?.has_college && (
          <div className="cc-sh-college" title={data.campus_stats.college_name}>
            <MapPinIcon width={15} height={15} aria-hidden="true" />
            <span>{data.campus_stats.college_name}</span>
          </div>
        )}
        <HeaderPopover name="messages" open={menu === 'messages'} onOpenChange={setter('messages')} label="Messages" panelLabel="Recent messages" badgeCount={messages} Icon={MessageIcon}>
          {({ close }) => <MessagesPreview close={close} />}
        </HeaderPopover>
        <HeaderPopover name="notifications" open={menu === 'notifications'} onOpenChange={setter('notifications')} label="Notifications" panelLabel="Recent notifications" badgeCount={notifications} Icon={BellIcon}>
          {({ close }) => <NotificationsPreview close={close} />}
        </HeaderPopover>
        <UserMenu user={user} open={menu === 'user'} onOpenChange={setter('user')} />
        {(location.pathname === '/' || location.pathname === '/dashboard') && (
          <Link to="/sell" className="cc-sh-header-sell">Sell an item</Link>
        )}
      </div>
    </header>
  );
});

export default Header;

// Minimal top bar for unauthenticated visitors on public routes.
export function GuestBar() {
  return (
    <header className="cc-guestbar">
      <Link to="/" className="cc-guestbar-brand">
        <span className="cc-sh-brand-mark" aria-hidden="true"><ShoppingBagIcon width={18} height={18} /></span>
        <span>CampusCircle</span>
      </Link>
      <nav className="cc-guestbar-nav" aria-label="Account">
        <Link to="/marketplace" className="cc-guestbar-link">Marketplace</Link>
        <Link to="/login" className="cc-guestbar-link">Login</Link>
        <Link to="/signup" className="cc-ui-btn sm">Get Started</Link>
      </nav>
    </header>
  );
}
