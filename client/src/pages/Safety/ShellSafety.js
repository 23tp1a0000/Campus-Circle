import { Link } from 'react-router-dom';
import useDocumentTitle from '../../components/common/useDocumentTitle';
import { FlagIcon, IdCardIcon, LifeBuoyIcon, MeetupIcon, MessageIcon, ShieldCheckIcon, WalletIcon } from '../../components/icons';
import '../../components/marketplace/marketplace.css';
import './safety.css';

const TIPS = [
  { Icon: MeetupIcon, title: 'Meet in public campus spots', text: 'Library entrances, student centres and busy outdoor areas. Tell a friend where you’re going.' },
  { Icon: IdCardIcon, title: 'Verify before you exchange', text: 'Check the profile’s verified badge and confirm the item details before handing over cash or keys.' },
  { Icon: WalletIcon, title: 'Avoid risky payments', text: 'CampusCircle never asks for card details or codes in chat. Decline “pay me first” requests.' },
  { Icon: MessageIcon, title: 'Keep chats in-app', text: 'Stay in CampusCircle messages so there’s a record. Block anyone who pressures you.' },
  { Icon: ShieldCheckIcon, title: 'Protect personal info', text: 'Keep your phone, address and student ID private until you’re confident in the deal.' },
  { Icon: FlagIcon, title: 'Report suspicious activity', text: 'Fake listing, harassment or a scam attempt? Reports are reviewed by our team.' },
];

export default function ShellSafety() {
  useDocumentTitle('Safety');
  return (
    <div className="cc-ui-page mk-page">
      <header className="cc-ui-head">
        <div><span className="cc-ui-eyebrow">Trust &amp; safety</span><h1>Stay safe on campus</h1><p>Simple habits that keep student-to-student exchanges safe.</p></div>
      </header>

      <div className="sf-actions">
        <Link to="/report-an-issue" className="cc-ui-card sf-action"><FlagIcon width={22} height={22} aria-hidden="true" /><span><strong>Report an issue</strong><small>Tell us about a problem or a safety concern</small></span></Link>
        <Link to="/reports" className="cc-ui-card sf-action"><ShieldCheckIcon width={22} height={22} aria-hidden="true" /><span><strong>My reports</strong><small>Track the status of reports you’ve filed</small></span></Link>
        <Link to="/help" className="cc-ui-card sf-action"><LifeBuoyIcon width={22} height={22} aria-hidden="true" /><span><strong>Help &amp; support</strong><small>Get in touch if something feels urgent</small></span></Link>
      </div>

      <ul className="cc-ui-grid sf-grid">
        {TIPS.map(({ Icon, title, text }) => (
          <li key={title} className="cc-ui-card sf-tip">
            <span className="sf-ico"><Icon width={22} height={22} aria-hidden="true" /></span>
            <h2>{title}</h2>
            <p>{text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
