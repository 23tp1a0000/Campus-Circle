import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PublicShell from '../components/landing/PublicShell';

// Pages that show the marketing header/footer. Login / registration / password
// reset pages render their own split-panel card (components/auth/AuthShell).
const CHROME_PATHS = new Set([
  '/',
  '/about',
  '/help',
  '/safety',
  '/contact',
  '/report-an-issue',
  '/privacy',
  '/terms',
]);

// Wraps every public page in the `.pub` scope (light theme from
// styles/public-theme.css, all selectors scoped so it never leaks into the app).
export default function AuthLayout() {
  const { pathname } = useLocation();
  const { isAuthenticated } = useAuth();
  // Signed-in users get the in-app (shell) version of the safety page.
  if (isAuthenticated && pathname.replace(/(.)\/$/, '$1') === '/safety') return <Navigate to="/safety-center" replace />;
  const chrome = CHROME_PATHS.has(pathname.replace(/(.)\/$/, '$1'));
  return (
    <PublicShell header={chrome} footer={chrome}>
      <Outlet />
    </PublicShell>
  );
}
