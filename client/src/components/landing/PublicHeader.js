import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Icon, LogoMark } from './Icon';

const LINKS = [
  ['Marketplace', '/#marketplace'],
  ['How It Works', '/#how'],
  ['Benefits', '/#benefits'],
  ['Safety', '/#safety'],
  ['FAQ', '/#faq'],
];

export default function PublicHeader() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [stuck, setStuck] = useState(false);
  const menuRef = useRef(null);
  const menuBtnRef = useRef(null);
  const closeBtnRef = useRef(null);

  const closeMenu = useCallback(() => setOpen(false), []);

  // nav gets a glass background once the page is scrolled
  useEffect(() => {
    let ticking = false;
    const frame = () => {
      ticking = false;
      setStuck(window.scrollY > 30);
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(frame);
      }
    };
    frame();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // mobile menu: inert while closed, scroll lock + Escape while open
  useEffect(() => {
    const menu = menuRef.current;
    if (menu) menu.inert = !open;
    if (!open) return undefined;
    document.body.style.overflow = 'hidden';
    const focusTimer = setTimeout(() => closeBtnRef.current?.focus(), 80);
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // close the menu on navigation
  useEffect(() => {
    setOpen(false);
  }, [location.key]);

  return (
    <>
      <header className={`nav${stuck ? ' stuck' : ''}`} id="nav">
        <div className="nav-in">
          <Link className="logo" to="/#top" aria-label="CampusCircle — home">
            <LogoMark />
            <span>CampusCircle</span>
          </Link>
          <nav className="nav-links" aria-label="Primary">
            {LINKS.map(([label, to]) => (
              <Link key={label} to={to}>{label}</Link>
            ))}
          </nav>
          <div className="nav-cta">
            {isAuthenticated ? (
              <Link className="btn btn-p btn-sm" to="/dashboard">
                Go to dashboard <Icon name="arrow" className="go" />
              </Link>
            ) : (
              <>
                <Link className="link-login" to="/login">Login</Link>
                <Link className="btn btn-p btn-sm" to="/signup">
                  Get Started <Icon name="arrow" className="go" />
                </Link>
              </>
            )}
            <button
              type="button"
              className="menu-btn"
              id="menuBtn"
              ref={menuBtnRef}
              aria-expanded={open}
              aria-controls="mmenu"
              aria-label="Open menu"
              onClick={() => setOpen(true)}
            >
              <Icon name="menu" />
            </button>
          </div>
        </div>
      </header>

      <div className={`mmenu${open ? ' open' : ''}`} id="mmenu" ref={menuRef}>
        <div className="mm-top">
          <Link className="logo" to="/#top" onClick={closeMenu}>
            <LogoMark />
            <span>CampusCircle</span>
          </Link>
          <button
            type="button"
            className="menu-btn"
            id="menuClose"
            ref={closeBtnRef}
            aria-label="Close menu"
            onClick={() => {
              closeMenu();
              menuBtnRef.current?.focus();
            }}
          >
            <Icon name="x" />
          </button>
        </div>
        <nav className="mm-links" aria-label="Mobile">
          {LINKS.map(([label, to], i) => (
            <Link key={label} to={to} onClick={closeMenu} style={{ '--i': i }}>{label}</Link>
          ))}
        </nav>
        <div className="mm-cta">
          {isAuthenticated ? (
            <Link className="btn btn-w btn-block" to="/dashboard" onClick={closeMenu}>
              Go to dashboard <Icon name="arrow" className="go" />
            </Link>
          ) : (
            <>
              <Link className="btn btn-o btn-block" to="/login" onClick={closeMenu}>Login</Link>
              <Link className="btn btn-w btn-block" to="/signup" onClick={closeMenu}>
                Get Started <Icon name="arrow" className="go" />
              </Link>
            </>
          )}
        </div>
      </div>
    </>
  );
}
