import { Link } from 'react-router-dom';
import InfoPage from '../../components/landing/InfoPage';

const faqs = [
  {
    question: 'How do I create and verify my account?',
    answer: 'Tap Create Account, verify your mobile number with OTP, upload your college ID, fill in your student details, and choose a secure password. Verification status will update after review.',
  },
  {
    question: 'Why is my profile still incomplete?',
    answer: 'Your account can be active even before every profile field is complete. Add your department, year, and bio to improve trust, visibility, and search discovery.',
  },
  {
    question: 'How do I stay safe while buying or selling?',
    answer: 'Meet in public campus locations, use in-app messaging, verify the other user’s details, and never accept requests for off-platform payment or personal information.',
  },
  {
    question: 'What do I do if a listing feels suspicious?',
    answer: 'Report the listing or user directly from the listing page or contact support with screenshots and details so our moderation team can review it.',
  },
];

export default function Help() {
  return (
    <InfoPage title="Help & Support">
      <p>
        Need a hand with CampusCircle? This is your hub for account help, marketplace guidance, and safety support.
      </p>

      <div className="info-card">
        <h3>Frequently asked questions</h3>
        <div className="info-faq">
          {faqs.map((item) => (
            <div key={item.question}>
              <strong>{item.question}</strong>
              <span>{item.answer}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="info-grid">
        <div className="info-card">
          <h3>Account &amp; login</h3>
          <ul>
            <li>Recover your password using the login flow.</li>
            <li>Review your college verification status.</li>
            <li>Update your profile details securely.</li>
          </ul>
        </div>
        <div className="info-card">
          <h3>Marketplace guidance</h3>
          <ul>
            <li>List items with clear photos and honest descriptions.</li>
            <li>Use campus-safe meetups and verified exchanges.</li>
            <li>Keep messages in-app to preserve documentation.</li>
          </ul>
        </div>
        <div className="info-card">
          <h3>Reporting &amp; support</h3>
          <ul>
            <li>Report suspicious listings or messages.</li>
            <li>Use the Safety Center for trusted meetup guidance.</li>
            <li>Contact support for account or moderation help.</li>
          </ul>
        </div>
      </div>

      <div className="info-actions">
        <Link className="btn btn-p" to="/safety">Safety Center</Link>
        <Link className="btn btn-g" to="/report-an-issue">Report an issue</Link>
        <Link className="btn btn-g" to="/contact">Contact support</Link>
      </div>
    </InfoPage>
  );
}
