import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import useDocumentTitle from '../../components/common/useDocumentTitle';
import useDialogFocus from '../../components/common/useDialogFocus';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/Toast';
import { BoltIcon, CheckCircleIcon, ChevronRightIcon, CopyIcon, FlagIcon, IdCardIcon, LifeBuoyIcon, MapPinIcon, MessageIcon, ShieldCheckIcon, WalletIcon } from '../../components/icons';
import { myReports } from '../../services/reportService';
import ReportProblemModal from '../../components/moderation/ReportProblemModal';
import MyReportsDrawer, { activeReportCount } from './MyReportsDrawer';
import SafeZonesModal from './SafeZonesModal';
import { CHECKLIST_ITEMS, SAFETY_FAQS } from './safetyData';
import './safety.css';

const PILLARS = [
  { id:'public', title:'Meet in public campus spots', description:'Choose a visible, busy place and meet during daylight or staffed hours.', Icon:MapPinIcon, label:'Recommended' },
  { id:'verify', title:'Verify before you exchange', description:'Take a moment to confirm the person and item before money changes hands.', Icon:IdCardIcon },
  { id:'payments', title:'Avoid risky payments', description:'Keep payment simple, in person, and tied to the item you inspected.', Icon:WalletIcon },
  { id:'chat', title:'Keep chats in-app', description:'In-app conversations preserve context and make it easier to report concerns.', Icon:MessageIcon },
  { id:'privacy', title:'Protect personal information', description:'Keep your room number, phone, and student ID private in chat.', Icon:ShieldCheckIcon },
  { id:'report', title:'Report suspicious activity', description:'Flag pressure, unsafe meetups, prohibited items, or misleading listings.', Icon:FlagIcon },
];
const CHECKLIST_KEY = 'cc-safety-checklist-v1';
function readChecklist(scope) {
  if(typeof window==='undefined')return {};
  try { const value=JSON.parse(window.localStorage.getItem(`${CHECKLIST_KEY}:${scope}`)||'{}'); return value && typeof value==='object'?value:{}; }
  catch { return {}; }
}
function refFromSearch(params) { const listing=params.get('listing'); const user=params.get('user'); return listing?`/listings/${listing}`:user?`@${user}`:''; }

function QuickAction({icon:Icon,title,summary,detail,onClick,tone=''}) {
  return <button type="button" className={`safety-quick-action ${tone}`} onClick={onClick}><span className="safety-quick-icon"><Icon width={21} height={21}/></span><span className="safety-quick-copy"><strong>{title}</strong><small>{summary}</small></span>{detail && <span className="safety-quick-detail">{detail}</span>}<ChevronRightIcon className="safety-quick-arrow" width={17} height={17}/></button>;
}

function UrgentHelpDialog({open,onClose,onCopy}) {
  const dialogRef=useRef(null);
  useDialogFocus(open,dialogRef,onClose,'a,button');
  if(!open)return null;
  return <div className="safety-overlay" role="presentation" onMouseDown={(e)=>{if(e.target===e.currentTarget)onClose();}}><section ref={dialogRef} className="safety-dialog safety-urgent-dialog" role="dialog" aria-modal="true" aria-labelledby="urgent-help-title">
    <header className="safety-dialog-head"><div><span className="safety-kicker">If you feel unsafe, get help first</span><h2 id="urgent-help-title">Urgent help &amp; campus security</h2><p>For immediate danger in India, contact emergency services before filing an in-app report.</p></div><button type="button" className="safety-icon-btn" aria-label="Close urgent help" onClick={onClose}>×</button></header>
    <div className="safety-urgent-body"><a className="safety-emergency-number" href="tel:112"><span><small>INDIA EMERGENCY NUMBER</small><strong>112</strong><em>Call emergency services</em></span><span aria-hidden="true">↗</span></a>
      <div className="safety-contact-row"><span className="safety-contact-icon"><LifeBuoyIcon width={19} height={19}/></span><div><strong>Campus security desk</strong><p>Use the number on your student ID or in your college’s official directory. Campus-specific numbers are not listed in your account.</p></div></div>
      <div className="safety-contact-row"><span className="safety-contact-icon"><ShieldCheckIcon width={19} height={19}/></span><div><strong>CampusCircle safety team</strong><p>Submit a report any time. It will be added to the private moderator queue so you can track follow-up in My reports.</p></div></div>
      <div className="safety-dialog-actions"><button type="button" className="safety-secondary" onClick={()=>onCopy('112') }><CopyIcon width={15} height={15}/> Copy 112</button><button type="button" className="safety-primary" onClick={onClose}>Close</button></div>
    </div>
  </section></div>;
}

export default function SafetyCenterPage() {
  const { currentUser }=useAuth();
  const navigate=useNavigate();
  const toast=useToast();
  const [searchParams]=useSearchParams();
  const initialReference=useMemo(()=>refFromSearch(searchParams),[searchParams]);
  const [reportOpen,setReportOpen]=useState(false);
  const [reportsOpen,setReportsOpen]=useState(false);
  const [zonesOpen,setZonesOpen]=useState(false);
  const [urgentOpen,setUrgentOpen]=useState(false);
  const [reports,setReports]=useState([]);
  const [reportsLoading,setReportsLoading]=useState(true);
  const [reportsError,setReportsError]=useState(false);
  const [openFaq,setOpenFaq]=useState(-1);
  const scope=currentUser?.id || 'student';
  const [checks,setChecks]=useState(()=>readChecklist(scope));
  useDocumentTitle('Trust & Safety Center');

  const loadReports=useCallback(async()=>{
    setReportsLoading(true);setReportsError(false);
    try{setReports(await myReports());}catch{setReportsError(true);}finally{setReportsLoading(false);}
  },[]);
  useEffect(()=>{loadReports();},[loadReports]);
  useEffect(()=>{setChecks(readChecklist(scope));},[scope]);
  const checkedCount=CHECKLIST_ITEMS.filter((item)=>checks[item.id]).length;
  const active=activeReportCount(reports);
  const campusName=currentUser?.college?.name || 'your campus';
  const toggleCheck=(id)=>setChecks((previous)=>{
    const next={...previous,[id]:!previous[id]};
    try{localStorage.setItem(`${CHECKLIST_KEY}:${scope}`,JSON.stringify(next));}catch{/* checklist still works for this session */}
    return next;
  });
  const copyText=async(text)=>{
    try{await navigator.clipboard.writeText(text);toast.success(`${text} copied to clipboard.`);}catch{toast.error('Could not copy. Please note the number above.');}
  };
  const onReportSubmitted=(report)=>setReports((items)=>[report,...items.filter((item)=>item.id!==report.id)]);
  const focusReport=()=>setReportOpen(true);

  return <div className="safety-center-page">
    <div className="safety-center-wrap">
      <header className="safety-hero"><div><span className="safety-eyebrow"><ShieldCheckIcon width={14} height={14}/> TRUST &amp; SAFETY</span><h1>Stay safe on campus</h1><p>Verified student-to-student exchanges backed by campus safety tools.</p></div><div className="safety-campus-chip"><span className="safety-campus-dot"/><span><small>YOUR CAMPUS</small><strong>{campusName}</strong></span></div></header>

      <section className="safety-tier safety-actions-tier" aria-label="Safety actions"><div className="safety-section-heading"><div><span className="safety-section-index">01</span><div><h2>Get help or track a concern</h2><p>Fast routes to the support tools students use most.</p></div></div></div>
        <div className="safety-quick-actions"><QuickAction icon={FlagIcon} title="Report an issue" summary="Tell the safety team what happened" onClick={focusReport}/><QuickAction icon={ShieldCheckIcon} title="My reports" summary="View status and moderator progress" detail={reportsLoading?'Loading…':`${active} active`} onClick={()=>setReportsOpen(true)}/><QuickAction icon={LifeBuoyIcon} title="Urgent help & campus security" summary="Emergency contacts and next steps" onClick={()=>setUrgentOpen(true)} tone="urgent"/></div>
      </section>

      <section className="safety-tier" aria-labelledby="safety-pillars-title"><div className="safety-section-heading"><div><span className="safety-section-index">02</span><div><h2 id="safety-pillars-title">A safer exchange, step by step</h2><p>Small choices that help protect you and your campus community.</p></div></div></div>
        <div className="safety-pillar-grid">{PILLARS.map(({id,title,description,Icon,label})=><article className={`safety-pillar safety-pillar-${id}`} key={id}><div className="safety-pillar-top"><span className="safety-pillar-icon"><Icon width={19} height={19}/></span>{label&&<span className="safety-recommended">{label}</span>}</div><h3>{title}</h3><p>{description}</p>
          {id==='public'&&<button className="safety-inline-action" type="button" onClick={()=>setZonesOpen(true)}>View safe meetup zones <span>→</span></button>}
          {id==='verify'&&<><div className="safety-verified-preview"><span className="safety-mini-badge"><CheckCircleIcon width={13} height={13}/> Verified Student</span><small>.edu identity checked</small></div><ul className="safety-mini-checks"><li>Check the verified badge</li><li>Inspect the item in person</li><li>Confirm condition before handover</li></ul></>}
          {id==='payments'&&<div className="safety-payment-pills"><span className="is-do"><b>Do</b> Cash / instant UPI at meetup</span><span className="is-dont"><b>Don’t</b> Deposits or gift cards</span><small>CampusCircle never asks for OTPs or card details in chat.</small></div>}
          {id==='chat'&&<button className="safety-inline-action" type="button" onClick={()=>navigate('/settings?tab=blocked')}>Manage blocked users <span>→</span></button>}
          {id==='privacy'&&<Link className="safety-inline-action" to="/settings?tab=privacy">Privacy settings <span>→</span></Link>}
          {id==='report'&&<button className="safety-inline-action" type="button" onClick={focusReport}>Flag a listing or user <span>→</span></button>}
        </article>)}</div>
      </section>

      <section className={`safety-tier safety-checklist-tier${checkedCount===4?' is-ready':''}`} aria-labelledby="safety-checklist-title"><div className="safety-section-heading"><div><span className="safety-section-index">03</span><div><h2 id="safety-checklist-title">Pre-meetup readiness</h2><p>A quick check before you head out for an exchange.</p></div></div><span className="safety-progress-count" aria-live="polite">{checkedCount}/4 {checkedCount===4?'Ready for safe exchange':'ready'}</span></div><div className="safety-progress-track" role="progressbar" aria-label="Pre-meetup readiness" aria-valuemin="0" aria-valuemax="4" aria-valuenow={checkedCount}><span style={{width:`${checkedCount*25}%`}}/></div><div className="safety-checklist">{CHECKLIST_ITEMS.map((item)=><label key={item.id} className={`safety-check-item${checks[item.id]?' is-checked':''}`}><input type="checkbox" checked={Boolean(checks[item.id])} onChange={()=>toggleCheck(item.id)}/><span className="safety-custom-check" aria-hidden="true">✓</span><span>{item.label}</span></label>)}</div></section>

      <section className="safety-tier safety-faq-tier" aria-labelledby="safety-faq-title"><div className="safety-section-heading"><div><span className="safety-section-index">04</span><div><h2 id="safety-faq-title">Trust &amp; safety FAQ</h2><p>Answers to the questions students ask before they trade.</p></div></div></div><div className="safety-faq-list">{SAFETY_FAQS.map((faq,index)=><article className={`safety-faq-item${openFaq===index?' is-open':''}`} key={faq.question}><h3><button type="button" aria-expanded={openFaq===index} aria-controls={`safety-faq-answer-${index}`} onClick={()=>setOpenFaq((current)=>current===index?-1:index)}>{faq.question}<span aria-hidden="true">{openFaq===index?'−':'+'}</span></button></h3>{openFaq===index&&<div className="safety-faq-answer" id={`safety-faq-answer-${index}`}><p>{faq.answer}</p>{index===2&&<Link to="/settings?tab=blocked">Review blocked users →</Link>}</div>}</article>)}</div></section>
      <footer className="safety-footer-note"><BoltIcon width={16} height={16}/><p><strong>Your safety comes first.</strong> If you are in immediate danger, call <a href="tel:112">112</a> in India. Online reports are not an emergency service.</p><button type="button" onClick={()=>setUrgentOpen(true)}>Emergency contacts <span>→</span></button></footer>
    </div>
    <ReportProblemModal open={reportOpen} initialReference={initialReference} onClose={()=>setReportOpen(false)} onSubmitted={onReportSubmitted} onViewReports={()=>setReportsOpen(true)}/>
    <MyReportsDrawer open={reportsOpen} reports={reports} loading={reportsLoading} error={reportsError} onClose={()=>setReportsOpen(false)} onRetry={loadReports}/>
    <SafeZonesModal open={zonesOpen} campusName={campusName} onClose={()=>setZonesOpen(false)}/>
    <UrgentHelpDialog open={urgentOpen} onClose={()=>setUrgentOpen(false)} onCopy={copyText}/>
  </div>;
}
