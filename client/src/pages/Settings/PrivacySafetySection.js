import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../components/common/Toast';
import { createSafetyReport, downloadAccountData } from '../../services/settingsService';
import { SettingsIcon, SettingsModal, StatusBadge } from './settingsComponents';
import Select from '../../components/common/Select';

const CARDS = [
  { id:'verification', icon:'shield', title:'Campus ID verification', text:'Build trust with a verified student badge.' },
  { id:'safety', icon:'safety', title:'Campus Safety Center', text:'Practical tips for safer campus meetups.' },
  { id:'privacy', icon:'privacy', title:'Privacy policy & data controls', text:'See how your data is used and download it.' },
  { id:'report', icon:'flag', title:'Report a safety issue', text:'Tell our team about a concern.' },
];
const CATEGORIES = [['SCAM','Scam / Fraud'],['HARASSMENT','Harassment'],['PROHIBITED_ITEM','Prohibited item'],['OTHER','Bug / Other issue']];

export default function PrivacySafetySection({ user }) {
  const [active, setActive] = useState('');
  const [category, setCategory] = useState('SCAM');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const toast = useToast();
  const verified = Boolean(user.is_verified || user.verification_status === 'VERIFIED');
  const submitReport = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try { await createSafetyReport({category, description:description.trim()}); setActive('reported'); setDescription(''); toast.success('Thanks for letting us know. Our safety team will review your report.'); }
    catch (e) { const detail=e?.response?.data?.detail; setError(typeof detail==='string'?detail:detail?.message || 'We could not submit your report. Please try again.'); }
    finally { setBusy(false); }
  };
  const exportData = async () => {
    setExportBusy(true);
    try { const blob = await downloadAccountData(); const url = URL.createObjectURL(blob); const anchor=document.createElement('a'); anchor.href=url; anchor.download='campuscircle-account-data.json'; document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url); toast.success('Your account data download is ready.'); }
    catch { toast.error('Could not download your account data. Please try again.'); }
    finally { setExportBusy(false); }
  };
  const openCard = (id) => { if (id === 'report') { setCategory('SCAM'); setDescription(''); setError(''); } setActive(id); };

  return <section className="settings-panel" aria-labelledby="settings-privacy-title">
    <header className="settings-panel-head"><div><h2 id="settings-privacy-title">Privacy &amp; safety</h2><p>Tools and resources to help keep your campus exchanges secure.</p></div></header>
    <div style={{padding:'0 26px'}}><div className="settings-safety-banner"><SettingsIcon name="shieldcheck" size={19}/><span>Always meet buyers and sellers in public, well-lit campus spots like the library lobby or student center.</span></div></div>
    <div className="settings-resource-grid">{CARDS.map((card)=><button type="button" key={card.id} className="settings-resource" onClick={()=>openCard(card.id)}><span className="settings-resource-icon"><SettingsIcon name={card.icon}/></span><span className="settings-resource-copy"><strong>{card.title}</strong><span>{card.text}</span>{card.id === 'verification' && <span style={{marginTop:8}}><StatusBadge tone={verified?'verified':'pending'}>{verified?'Verified':user.verification_status==='PENDING'?'Pending':'Not submitted'}</StatusBadge></span>}</span><span className="settings-resource-arrow" aria-hidden="true">→</span></button>)}</div>
    {active === 'verification' && <SettingsModal title="Campus ID verification" description="A verified badge helps other students trade with confidence." onClose={()=>setActive('')}><div className="settings-note"><strong>Status: {verified?'Verified':user.verification_status==='PENDING'?'Pending review':'Not submitted'}</strong><br/>{verified?'Your student identity has been reviewed.':user.verification_status==='PENDING'?'Your ID is awaiting review by the campus team.':'Submit clear photos of both sides of your college ID. Your ID is stored privately and only used for verification.'}</div><div className="settings-modal-actions"><button type="button" className="settings-button" onClick={()=>setActive('')}>Close</button>{!verified && user.verification_status !== 'PENDING' && <button type="button" className="settings-button primary" onClick={()=>navigate('/profile/verification')}>Continue verification <SettingsIcon name="arrow" size={14}/></button>}</div></SettingsModal>}
    {active === 'safety' && <SettingsModal title="Campus Safety Center" description="A few thoughtful steps can make every exchange safer." onClose={()=>setActive('')}><div className="settings-note"><strong>Choose visible, public locations.</strong><br/>Meet during busy hours in a library lobby, student center, or staffed campus area. Let someone you trust know where you are meeting.<br/><br/><strong>Keep your details private.</strong><br/>Keep conversations on CampusCircle, never share passwords or one-time codes, and avoid sharing your room or home address.<br/><br/><strong>Need urgent help?</strong><br/>Contact your campus security desk. In India, call <a href="tel:112" style={{color:'#4f46e5',fontWeight:700}}>112</a> for emergency assistance.</div><div className="settings-modal-actions"><button type="button" className="settings-button" onClick={()=>setActive('')}>Done</button><button type="button" className="settings-button primary" onClick={()=>{setActive('');navigate('/safety-center');}}>View safety resources</button></div></SettingsModal>}
    {active === 'privacy' && <SettingsModal title="Privacy & data controls" description="Your account information is used to provide the student marketplace and keep it safe." onClose={()=>setActive('')}><div className="settings-note"><strong>What we keep</strong><br/>Your account includes contact details, student profile information, and marketplace activity. College ID photos are private and reviewed only for student verification. Your phone, email, and hall ticket number are not shown on your public profile.<br/><br/><strong>Your control</strong><br/>You can update profile details, choose notification preferences, block students, or request an export of account information below. For the full policy, see our <a href="/privacy" style={{color:'#4f46e5',fontWeight:650}}>Privacy Policy</a>.</div><div className="settings-modal-actions"><button type="button" className="settings-button" onClick={()=>setActive('')}>Close</button><button type="button" className="settings-button primary" disabled={exportBusy} onClick={exportData}>{exportBusy?'Preparing…':'Download account data'}</button></div></SettingsModal>}
    {active === 'report' && <SettingsModal title="Report a safety issue" description="Reports are private and reviewed by the CampusCircle moderation team." onClose={()=>!busy && setActive('')}><form onSubmit={submitReport}><div className="settings-field"><label htmlFor="safety-category">What happened?</label><Select id="safety-category" triggerClassName="cc-ui-select" value={category} options={CATEGORIES.map(([value,label])=>({value,label}))} onChange={(event)=>setCategory(event.target.value)}/></div><div className="settings-field"><label htmlFor="safety-description">Details</label><textarea id="safety-description" required minLength="8" maxLength="1000" value={description} onChange={(e)=>setDescription(e.target.value)} placeholder="Share what happened and any details that could help us review it."/><span className="settings-helper">Do not include passwords or one-time codes. {description.length}/1000</span></div>{error && <p role="alert" className="settings-error">{error}</p>}<div className="settings-modal-actions"><button type="button" className="settings-button" disabled={busy} onClick={()=>setActive('')}>Cancel</button><button type="submit" className="settings-button primary" disabled={busy || description.trim().length < 8}>{busy?'Submitting…':'Submit report'}</button></div></form></SettingsModal>}
    {active === 'reported' && <SettingsModal title="Report received" description="Thank you for helping keep CampusCircle safer for students." onClose={()=>setActive('')}><div className="settings-note">Your report has been recorded for moderation review. If you are in immediate danger, contact campus security or call <strong>112</strong>.</div><div className="settings-modal-actions"><button type="button" className="settings-button primary" onClick={()=>setActive('')}>Done</button></div></SettingsModal>}
  </section>;
}
