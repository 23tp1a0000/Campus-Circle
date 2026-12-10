import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../components/common/Toast';
import { downloadAccountData } from '../../services/settingsService';
import ReportProblemModal from '../../components/moderation/ReportProblemModal';
import { SettingsIcon, SettingsModal, StatusBadge } from './settingsComponents';

const CARDS = [
  { id: 'verification', icon: 'shield', title: 'Campus ID verification', text: 'Build trust with a verified student badge.' },
  { id: 'safety', icon: 'safety', title: 'Campus Safety Center', text: 'Practical tips for safer campus meetups.' },
  { id: 'privacy', icon: 'privacy', title: 'Privacy & data controls', text: 'See how your data is used and download it.' },
  { id: 'report', icon: 'flag', title: 'Report a safety issue', text: 'Tell our team about a concern.' },
];

export default function PrivacySafetySection({ user }) {
  const [active, setActive] = useState('');
  const [exportBusy, setExportBusy] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();
  const verified = Boolean(user.is_verified || user.verification_status === 'VERIFIED');

  const exportData = async () => {
    setExportBusy(true);
    try {
      const blob = await downloadAccountData();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'campuscircle-account-data.json';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast.success('Your account data download is ready.');
    } catch {
      toast.error('Could not download your account data. Please try again.');
    } finally {
      setExportBusy(false);
    }
  };

  const openCard = (id) => setActive(id);

  return (
    <>
      <section className="settings-panel settings-privacy-panel" aria-labelledby="settings-privacy-title">
        <header className="settings-panel-head">
          <div>
            <span className="settings-section-kicker">ACCOUNT PROTECTION</span>
            <h2 id="settings-privacy-title">Privacy &amp; safety</h2>
            <p>Simple controls and practical resources for safer campus exchanges.</p>
          </div>
          <span className="settings-privacy-chip"><SettingsIcon name="shieldcheck" size={15} /> Private by default</span>
        </header>

        <div className="settings-safety-banner-wrap">
          <div className="settings-safety-banner">
            <span className="settings-safety-banner-icon"><SettingsIcon name="shieldcheck" size={19} /></span>
            <div>
              <strong>Trade with confidence</strong>
              <p>Meet in a public, well-lit campus space and keep messages and payments on-platform.</p>
            </div>
          </div>
        </div>

        <div className="settings-resource-grid">
          {CARDS.map((card) => (
            <button
              type="button"
              key={card.id}
              className="settings-resource"
              onClick={() => openCard(card.id)}
              aria-haspopup="dialog"
            >
              <span className={`settings-resource-icon is-${card.id}`}><SettingsIcon name={card.icon} /></span>
              <span className="settings-resource-copy">
                <strong>{card.title}</strong>
                <span>{card.text}</span>
                {card.id === 'verification' && (
                  <span className="settings-resource-status">
                    <StatusBadge tone={verified ? 'verified' : 'pending'}>
                      {verified ? 'Verified' : user.verification_status === 'PENDING' ? 'Pending review' : 'Not submitted'}
                    </StatusBadge>
                  </span>
                )}
              </span>
              <span className="settings-resource-arrow" aria-hidden="true">→</span>
            </button>
          ))}
        </div>
      </section>

      {active === 'verification' && (
        <SettingsModal size="large" title="Campus ID verification" description="A verified badge helps other students trade with confidence." onClose={() => setActive('')}>
          <div className="settings-detail-grid">
            <article className="settings-detail-card">
              <span className="settings-detail-icon"><SettingsIcon name="shieldcheck" size={18} /></span>
              <h3>Your verification status</h3>
              <p>{verified ? 'Your student identity has been reviewed by the campus team.' : user.verification_status === 'PENDING' ? 'Your ID is awaiting review by the campus team.' : 'Submit clear photos of both sides of a current campus ID to request verification.'}</p>
              <StatusBadge tone={verified ? 'verified' : 'pending'}>{verified ? 'Verified student' : user.verification_status === 'PENDING' ? 'Pending review' : 'Not verified'}</StatusBadge>
            </article>
            <article className="settings-detail-card">
              <span className="settings-detail-icon"><SettingsIcon name="privacy" size={18} /></span>
              <h3>Your ID stays private</h3>
              <p>Campus ID images are reviewed privately and are never displayed on your public profile.</p>
            </article>
          </div>
          {!verified && user.verification_status !== 'PENDING' && (
            <div className="settings-detail-callout">
              <SettingsIcon name="safety" size={17} />
              <span>Verification is optional, but it helps other students feel confident when arranging a campus exchange.</span>
            </div>
          )}
          <div className="settings-modal-actions">
            <button type="button" className="settings-button" onClick={() => setActive('')}>Close</button>
            {!verified && user.verification_status !== 'PENDING' && (
              <button type="button" className="settings-button primary" onClick={() => navigate('/profile/verification')}>
                Continue verification <SettingsIcon name="arrow" size={14} />
              </button>
            )}
          </div>
        </SettingsModal>
      )}

      {active === 'safety' && (
        <SettingsModal size="large" title="Campus Safety Center" description="A few thoughtful steps can make every exchange safer." onClose={() => setActive('')}>
          <div className="settings-detail-grid">
            <article className="settings-detail-card">
              <span className="settings-detail-icon"><SettingsIcon name="safety" size={18} /></span>
              <h3>Meet in visible places</h3>
              <p>Choose a staffed, busy campus location and meet during daylight or open hours.</p>
            </article>
            <article className="settings-detail-card">
              <span className="settings-detail-icon"><SettingsIcon name="privacy" size={18} /></span>
              <h3>Protect your details</h3>
              <p>Keep your room number, passwords, one-time codes, and personal payment details private.</p>
            </article>
            <article className="settings-detail-card">
              <span className="settings-detail-icon"><SettingsIcon name="flag" size={18} /></span>
              <h3>Trust your instincts</h3>
              <p>Pause if someone pressures you to pay in advance or move the conversation off-platform.</p>
            </article>
            <article className="settings-detail-card">
              <span className="settings-detail-icon"><SettingsIcon name="shieldcheck" size={18} /></span>
              <h3>Check before paying</h3>
              <p>Inspect the item in person and confirm it matches the listing before completing an exchange.</p>
            </article>
          </div>
          <div className="settings-detail-callout">
            <SettingsIcon name="safety" size={17} />
            <span><strong>Immediate danger?</strong> Contact campus security. In India, call <a href="tel:112">112</a> for emergency assistance.</span>
          </div>
          <div className="settings-modal-actions">
            <button type="button" className="settings-button" onClick={() => setActive('')}>Done</button>
            <button type="button" className="settings-button primary" onClick={() => { setActive(''); navigate('/safety-center'); }}>
              View safety resources <SettingsIcon name="arrow" size={14} />
            </button>
          </div>
        </SettingsModal>
      )}

      {active === 'privacy' && (
        <SettingsModal size="large" title="Privacy & data controls" description="Your account information supports the marketplace while remaining private to you." onClose={() => setActive('')}>
          <div className="settings-detail-grid">
            <article className="settings-detail-card">
              <span className="settings-detail-icon"><SettingsIcon name="user" size={18} /></span>
              <h3>Account information</h3>
              <p>Your contact details, profile information, and marketplace activity support CampusCircle. Your phone, email, and hall ticket number are not shown on your public profile.</p>
            </article>
            <article className="settings-detail-card">
              <span className="settings-detail-icon"><SettingsIcon name="shieldcheck" size={18} /></span>
              <h3>Sensitive records</h3>
              <p>College ID photos are private and only reviewed for student verification. They are not shown on your public profile.</p>
            </article>
            <article className="settings-detail-card">
              <span className="settings-detail-icon"><SettingsIcon name="privacy" size={18} /></span>
              <h3>Your controls</h3>
              <p>Update your profile, notification preferences, blocked users, or request an export of your account data.</p>
            </article>
            <article className="settings-detail-card">
              <span className="settings-detail-icon"><SettingsIcon name="flag" size={18} /></span>
              <h3>Read the full policy</h3>
              <p>Review how account information is collected and used in the <a href="/privacy">Privacy Policy</a>.</p>
            </article>
          </div>
          <div className="settings-modal-actions">
            <button type="button" className="settings-button" onClick={() => setActive('')}>Close</button>
            <button type="button" className="settings-button primary" disabled={exportBusy} onClick={exportData}>
              {exportBusy ? 'Preparing…' : 'Download account data'}
            </button>
          </div>
        </SettingsModal>
      )}

      <ReportProblemModal open={active === 'report'} onClose={() => setActive('')} />
    </>
  );
}
