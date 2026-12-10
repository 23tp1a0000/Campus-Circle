import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import InfoPage from '../../components/landing/InfoPage';
import ReportProblemModal from '../../components/moderation/ReportProblemModal';
import { useAuth } from '../../context/AuthContext';

export default function ReportIssue() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const next = encodeURIComponent(`${location.pathname}${location.search}`);

  return <>
    <InfoPage title="Report an Issue">
      <p>
        If you&apos;ve run into a suspicious listing, a fraudulent user, a product bug, or something
        else that doesn&apos;t feel right, tell our campus team so we can look into it.
      </p>
      <p>
        Reports are private. When you submit from a signed-in account, we attach the page and
        related account context automatically so the team can investigate the right issue.
      </p>
      {isAuthenticated ? (
        <p><button type="button" className="btn btn-p" onClick={() => setOpen(true)}>Open report form</button></p>
      ) : (
        <p><Link className="btn btn-p" to={`/login?next=${next}`}>Sign in to report an issue</Link></p>
      )}
    </InfoPage>
    <ReportProblemModal open={open} onClose={() => setOpen(false)} />
  </>;
}
