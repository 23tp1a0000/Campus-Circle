import { useCallback, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { DashboardProvider } from '../context/DashboardContext';
import { BadgeProvider } from '../context/BadgeContext';
import { ToastProvider } from '../components/common/Toast';
import useDocumentTitle from '../components/common/useDocumentTitle';
import Sidebar from './Sidebar';
import Header, { GuestBar } from './Header';
import { titleFor } from './navConfig';
import '../styles/theme-light.css';
import './appShell.css';

const FIT_PAGES = new Set(['/my-listings', '/notifications']);

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';
const COLLAPSE_KEY = 'cc_sidebar_collapsed';

function readCollapsed() {
  try { return localStorage.getItem(COLLAPSE_KEY) === '1'; } catch { return false; }
}

// Signed-in pages get the app shell (sidebar + header) in the light premium theme.
// Guests browsing public routes (marketplace, listings) keep a minimal top bar.
// The theme class is scoped here, so landing / login / signup keep their own look.
export default function MainLayout() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const [navOpen, setNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const toggleRef = useRef(null);
  const sidebarRef = useRef(null);

  useDocumentTitle(titleFor(location.pathname));

  // Portals (dialogs, toasts) render under <body>, so the light tokens are mirrored there.
  useEffect(() => {
    document.body.classList.add('cc-body-light');
    return () => document.body.classList.remove('cc-body-light');
  }, []);

  const closeNav = useCallback((restoreFocus = false) => {
    setNavOpen(false);
    if (restoreFocus) toggleRef.current?.focus();
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((value) => {
      const next = !value;
      try { localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0'); } catch { /* storage unavailable: keep in memory */ }
      return next;
    });
  }, []);

  useEffect(() => { setNavOpen(false); }, [location.pathname]);

  // Drawer focus management: move focus in, trap Tab, Escape closes.
  useEffect(() => {
    if (!navOpen) return undefined;
    const root = sidebarRef.current;
    root?.querySelector(FOCUSABLE)?.focus();
    const onKey = (event) => {
      if (event.key === 'Escape') { closeNav(true); return; }
      if (event.key !== 'Tab' || !root) return;
      const items = Array.from(root.querySelectorAll(FOCUSABLE));
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [navOpen, closeNav]);

  const isMessages = location.pathname === '/messages' || location.pathname.startsWith('/messages/');

  if (!isAuthenticated) {
    return (
      <ToastProvider>
        <div className="cc-app-shell cc-guest-shell cc-theme-light">
          <GuestBar />
          <main id="cc-main" className="cc-guest-content"><Outlet /></main>
        </div>
      </ToastProvider>
    );
  }

  // These screens own the viewport: the page element becomes the scroll
  // container so headers and filter bars stay put and the feed scrolls inside.
  const isFitPage = FIT_PAGES.has(location.pathname);

  return (
    <DashboardProvider>
      <BadgeProvider>
        <ToastProvider>
          <div className={`cc-sh cc-theme-light${collapsed ? ' is-collapsed' : ''}`}>
            <a className="cc-skip-link" href="#cc-main">Skip to content</a>
            <Sidebar ref={sidebarRef} mobileOpen={navOpen} onNavigate={() => setNavOpen(false)} collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
            {navOpen && <button type="button" className="cc-sh-scrim" tabIndex={-1} aria-label="Close navigation menu" onClick={() => closeNav(true)} />}
            <div className="cc-sh-main">
              <Header ref={toggleRef} navOpen={navOpen} onToggleSidebar={() => setNavOpen((open) => !open)} />
              <main id="cc-main" tabIndex={-1} className={`cc-sh-content${isMessages ? ' is-messages-page' : ''}${isFitPage ? ' is-fit-page' : ''}`} key={location.pathname.split('/')[1]}>
                <Outlet />
              </main>
            </div>
          </div>
        </ToastProvider>
      </BadgeProvider>
    </DashboardProvider>
  );
}
