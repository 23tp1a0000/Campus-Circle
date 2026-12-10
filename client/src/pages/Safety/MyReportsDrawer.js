import { useRef } from 'react';
import useDialogFocus from '../../components/common/useDialogFocus';
import { CATEGORY_LABELS, REPORT_STATUS } from './safetyData';

export const activeReportCount = (reports=[]) => reports.filter((report)=>['PENDING','UNDER_REVIEW'].includes(report.status)).length;
export const displayCaseId = (report) => `CC-${String(report?.id || '').replaceAll('-','').slice(0,8).toUpperCase()}`;
function formatDate(value) { const date=new Date(value); return Number.isNaN(date.getTime())?'Date unavailable':date.toLocaleString(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}); }

export default function MyReportsDrawer({ open, reports, loading, error, onClose, onRetry }) {
  const panelRef = useRef(null);
  useDialogFocus(open,panelRef,onClose,'button, a');
  if (!open) return null;
  const active=activeReportCount(reports);
  return <div className="safety-drawer-scrim" role="presentation" onMouseDown={(e)=>{if(e.target===e.currentTarget)onClose();}}>
    <aside ref={panelRef} className="safety-drawer" role="dialog" aria-modal="true" aria-labelledby="safety-reports-title">
      <header className="safety-drawer-head"><div><span className="safety-kicker">Your account</span><h2 id="safety-reports-title">My reports</h2><p>{active} active {active===1?'case':'cases'} · Only you and moderators can see these.</p></div><button type="button" className="safety-icon-btn" aria-label="Close reports" onClick={onClose}>×</button></header>
      <div className="safety-drawer-body" aria-live="polite">
        {loading ? <div className="safety-loading-list" aria-label="Loading reports">{[1,2,3].map((x)=><div className="safety-loading-card" key={x}/>)}</div>
        : error ? <div className="safety-inline-error" role="alert">We couldn’t load your reports. <button type="button" className="safety-text-button" onClick={onRetry}>Try again</button></div>
        : reports.length===0 ? <div className="safety-reports-empty"><span className="safety-empty-icon">✓</span><h3>No reports yet</h3><p>When you submit a safety concern, you can track its progress here.</p></div>
        : <ol className="safety-report-list">{reports.map((report)=>{
          const state=REPORT_STATUS[report.status] || REPORT_STATUS.PENDING;
          const category=CATEGORY_LABELS[report.safety_category] || CATEGORY_LABELS[report.reason] || 'Safety concern';
          return <li key={report.id} className="safety-report-item"><div className="safety-report-top"><div><span className="safety-report-case">#{displayCaseId(report)}</span><h3>{category}</h3></div><span className={`safety-status-pill ${state.tone}`}>{state.label}</span></div><p className="safety-report-date">Submitted {formatDate(report.created_at)}</p>{report.target_reference && <p className="safety-report-target">Reference · {report.target_reference}</p>}
            <div className="safety-timeline" aria-label={`Report status: ${state.label}`}><div className={`safety-timeline-step ${state.step>=0?'complete':''}`}><i/ ><span>Submitted</span></div><div className={`safety-timeline-step ${state.step>=1?'complete':''}`}><i/><span>Under review</span></div><div className={`safety-timeline-step ${state.step>=2?'complete':''}`}><i/><span>{report.status==='DISMISSED'?'Closed':'Resolved'}</span></div></div>
          </li>;
        })}</ol>}
      </div>
    </aside>
  </div>;
}
