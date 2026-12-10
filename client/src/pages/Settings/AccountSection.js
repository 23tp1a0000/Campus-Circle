import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/Toast';
import { requestCollegeEmailOtp, verifyCollegeEmailOtp } from '../../services/settingsService';
import { SettingsIcon, SettingsModal, StatusBadge } from './settingsComponents';

function formatIndianPhone(phone) {
  if (!phone) return 'Not provided';
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  if (digits.length === 10) return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  return phone;
}

export default function AccountSection({ user, onUserUpdated }) {
  const { logout } = useAuth();
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const [dialog, setDialog] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`@${user.username}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch { toast.error('Could not copy handle. Please copy it manually.'); }
  };
  const openEmail = () => { setDialog('email'); setEmail(user.email || ''); setCode(''); setStep('email'); setError(''); };
  const sendCode = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try { const result = await requestCollegeEmailOtp(email.trim()); setStep('code'); toast.success(result.message || 'Verification code sent.'); }
    catch (e) { const detail=e?.response?.data?.detail; setError(typeof detail==='string'?detail:detail?.message || 'Could not send a verification code. Try again.'); }
    finally { setBusy(false); }
  };
  const verify = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try { const updated = await verifyCollegeEmailOtp(email.trim(), code.trim()); onUserUpdated(updated); setDialog(''); toast.success('College email verified and linked.'); }
    catch (e) { const detail=e?.response?.data?.detail; setError(typeof detail==='string'?detail:detail?.message || 'That code is invalid or expired. Try again.'); }
    finally { setBusy(false); }
  };
  const signOut = async () => { await logout(); window.location.assign('/login'); };
  const phoneVerified = Boolean(user.phone);
  const verifiedEmail = Boolean(user.college_email_verified);

  return <>
    <section className="settings-panel" aria-labelledby="settings-account-title">
      <header className="settings-panel-head"><div><h2 id="settings-account-title">Account &amp; Identity</h2><p>Your verified identity and contact information for campus transactions.</p></div><Link to="/profile?edit=true" className="settings-button">Edit profile <SettingsIcon name="arrow" size={14}/></Link></header>
      <div className="settings-body"><div className="settings-account-grid">
        <div className="settings-meta"><label>FULL NAME</label><div className="settings-meta-value">{user.full_name || 'Not provided'}</div></div>
        <div className="settings-meta"><label>USERNAME / HANDLE</label><div className="settings-meta-value">@{user.username || 'student'} <button type="button" className="settings-copy" onClick={copy} aria-label="Copy username handle" title={copied ? 'Copied!' : 'Copy handle'}><SettingsIcon name={copied ? 'check' : 'copy'} size={14}/></button>{copied && <span role="status" style={{fontSize:11,color:'#15803d'}}>Copied!</span>}</div></div>
        <div className="settings-meta"><label>PHONE NUMBER</label><div className="settings-meta-value">{formatIndianPhone(user.phone)} {phoneVerified && <StatusBadge>Verified</StatusBadge>}</div></div>
        <div className="settings-meta settings-meta-email"><label>COLLEGE EMAIL</label><div className="settings-meta-value settings-email-value">{verifiedEmail ? <><span className="settings-email-text" title={user.email}>{user.email}</span><StatusBadge className="settings-email-status">Verified</StatusBadge></> : <><span className="settings-email-text" title={user.email || 'Not linked'}>{user.email || 'Not linked'}</span>{user.email && <StatusBadge className="settings-email-status" tone="pending">Unverified</StatusBadge>}<button className="settings-inline-link settings-email-action" type="button" onClick={openEmail}>{user.email ? 'Verify email' : 'Link .edu email'}</button></>}</div></div>
      </div></div>
    </section>
    <section className="settings-zone" aria-labelledby="settings-session-title"><h3 id="settings-session-title">SESSION &amp; ACCOUNT</h3><div className="settings-row"><div className="settings-row-copy"><strong>Sign out of CampusCircle</strong><p>End this session on this device. You can sign back in at any time.</p></div><button type="button" className="settings-button danger" onClick={() => setDialog('logout')}>Log out</button></div></section>
    {dialog === 'email' && <SettingsModal title={step === 'email' ? 'Link your college email' : 'Enter your verification code'} description={step === 'email' ? 'Verify a college email address to strengthen your student identity.' : `Enter the six-digit code sent to ${email}. In local development, check the API server console.`} onClose={() => setDialog('')}>
      {step === 'email' ? <form onSubmit={sendCode}><div className="settings-field"><label htmlFor="college-email">College email</label><input id="college-email" type="email" autoComplete="email" required placeholder="you@college.edu" value={email} onChange={(e)=>setEmail(e.target.value)} pattern=".+\.(edu|edu\.[a-z]{2,})$" title="Use a college email ending in .edu or .edu.in"/><span className="settings-helper">Use a valid .edu or .edu.in address. We’ll send a one-time code.</span></div>{error && <p className="settings-error" role="alert">{error}</p>}<div className="settings-modal-actions"><button type="button" className="settings-button" onClick={()=>setDialog('')}>Cancel</button><button className="settings-button primary" disabled={busy}>{busy?'Sending…':'Send code'}</button></div></form> : <form onSubmit={verify}><div className="settings-field"><label htmlFor="college-email-otp">6-digit verification code</label><input id="college-email-otp" inputMode="numeric" autoComplete="one-time-code" required minLength="6" maxLength="6" pattern="[0-9]{6}" value={code} onChange={(e)=>setCode(e.target.value.replace(/\D/g,'').slice(0,6))} placeholder="000000"/></div>{error && <p className="settings-error" role="alert">{error}</p>}<div className="settings-modal-actions"><button type="button" className="settings-button" onClick={()=>setStep('email')}>Change email</button><button className="settings-button primary" disabled={busy || code.length !== 6}>{busy?'Verifying…':'Verify email'}</button></div></form>}
    </SettingsModal>}
    {dialog === 'logout' && <SettingsModal title="Sign out?" description="You’ll need to sign in again to access your CampusCircle account." onClose={()=>setDialog('')}><div className="settings-modal-actions"><button type="button" className="settings-button" onClick={()=>setDialog('')}>Stay signed in</button><button type="button" className="settings-button danger" onClick={signOut}>Log out</button></div></SettingsModal>}
  </>;
}
