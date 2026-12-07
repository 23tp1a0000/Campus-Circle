import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Icon } from './Icon';

// Shared body for About / Help / Contact / Privacy / Terms / Report / Safety.
// The `.pub` header and footer are supplied by AuthLayout.
export default function InfoPage({ title, children }) {
  const { isAuthenticated } = useAuth();
  const backTo = isAuthenticated ? '/dashboard' : '/';
  return (
    <main className="info" id="main">
      <div className="info-in">
        <Link className="info-back" to={backTo}>
          <Icon name="arrow" className="back-ic" />
          {isAuthenticated ? 'Back to dashboard' : 'Back to home'}
        </Link>
        <h1>{title}</h1>
        <div className="info-body">{children}</div>
      </div>
    </main>
  );
}
