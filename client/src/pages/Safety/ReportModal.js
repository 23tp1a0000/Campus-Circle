import { useEffect, useRef, useState } from 'react';
import useDialogFocus from '../../components/common/useDialogFocus';
import { useToast } from '../../components/common/Toast';
import { createSafetyIncident } from '../../services/reportService';
import { INCIDENT_CATEGORIES } from './safetyData';

function closeOnBackdrop(event, close) { if (event.target === event.currentTarget) close(); }
function caseId(report) { return `CC-${String(report?.id || '').replaceAll('-', '').slice(0, 8).toUpperCase()}`; }

export default function ReportModal({ open, initialReference = '', onClose, onSubmitted, onViewReports }) {
  const dialogRef = useRef(null);
  const fileRef = useRef(null);
  const [step, setStep] = useState(0);
  const [category, setCategory] = useState('SCAM_FAKE_LISTING');
  const [reference, setReference] = useState(initialReference);
  const [description, setDescription] = useState('');
  const [evidence, setEvidence] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(null);
  const toast = useToast();
  useDialogFocus(open, dialogRef, onClose, 'button, input, textarea');
  useEffect(() => {
    if (open) {
      setStep(0); setCategory('SCAM_FAKE_LISTING'); setReference(initialReference); setDescription('');
      setEvidence(null); setError(''); setCreated(null);
    }
  }, [open, initialReference]);
  if (!open) return null;

  const chooseFile = (file) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setEvidence(null);
      setError('Choose a PNG, JPG, or WebP screenshot smaller than 5 MB.');
      return;
    }
    setError('');
    setEvidence(file);
  };
  const submit = async (event) => {
    event.preventDefault();
    if (description.trim().length < 8) { setError('Add a few details so our moderators can review this safely.'); return; }
    setBusy(true); setError('');
    const form = new FormData();
    form.append('category', category);
    form.append('description', description.trim());
    if (reference.trim()) form.append('target_reference', reference.trim());
    if (evidence) form.append('evidence', evidence);
    try {
      const report = await createSafetyIncident(form);
      setCreated(report);
      setStep(2);
      onSubmitted?.(report);
      toast.success('Your report was submitted securely.');
    } catch (requestError) {
      const detail = requestError?.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : detail?.message || 'Your report could not be submitted. Please try again.');
    } finally { setBusy(false); }
  };
  const finish = () => { setStep(0); setCreated(null); setDescription(''); setEvidence(null); onClose(); };

  return <div className="safety-overlay" role="presentation" onMouseDown={(event)=>closeOnBackdrop(event,finish)}>
    <section ref={dialogRef} className="safety-dialog safety-report-dialog" role="dialog" aria-modal="true" aria-labelledby="safety-report-title">
      <div className="safety-dialog-head"><div><span className="safety-kicker">Private to the safety team</span><h2 id="safety-report-title">{step===2?'Report received':step===0?'Report an issue':'Tell us what happened'}</h2><p>{step===0?'Choose the concern that best describes what happened.':step===1?'Add context so our moderators can investigate.':'Your case has been added to My reports.'}</p></div><button type="button" className="safety-icon-btn" onClick={finish} aria-label="Close report dialog">×</button></div>
      {step < 2 && <div className="safety-stepper" aria-label={`Step ${step+1} of 2`}><span className={step>=0?'is-active':''}/><span className={step>=1?'is-active':''}/><small>Step {step+1} of 2</small></div>}
      {step===0 && <div className="safety-dialog-content"><div className="safety-category-options" role="radiogroup" aria-label="Report category">{INCIDENT_CATEGORIES.map((item)=><button type="button" role="radio" aria-checked={category===item.value} key={item.value} className={`safety-category-option${category===item.value?' selected':''}`} onClick={()=>setCategory(item.value)}><span className="safety-radio-dot"/><span><strong>{item.label}</strong><small>{item.value==='NO_SHOW_UNSAFE_MEETUP'?'Unsafe exchange, pressure, or a missed meetup.':'A concern involving a student or marketplace listing.'}</small></span></button>)}</div><div className="safety-dialog-actions"><button className="safety-primary" type="button" onClick={()=>setStep(1)}>Continue <span aria-hidden="true">→</span></button></div></div>}
      {step===1 && <form className="safety-dialog-content" onSubmit={submit}>
        <label className="safety-field"><span>Listing URL or student handle <em>Optional</em></span><input value={reference} onChange={(e)=>setReference(e.target.value)} maxLength={300} placeholder="https://campuscircle… or @student_handle" autoComplete="off"/></label>
        <label className="safety-field"><span>What happened?</span><textarea value={description} onChange={(e)=>setDescription(e.target.value)} minLength={8} maxLength={1000} required rows={4} placeholder="Share the timeline and details that will help the team investigate."/><small>{description.length}/1000 characters. Don’t include passwords or one-time codes.</small></label>
        <div className="safety-field"><span>Screenshot <em>Optional</em></span><button type="button" className={`safety-upload${evidence?' has-file':''}`} onClick={()=>fileRef.current?.click()} onDragOver={(e)=>e.preventDefault()} onDrop={(e)=>{e.preventDefault();chooseFile(e.dataTransfer.files?.[0]);}}><span className="safety-upload-mark">↑</span><span><strong>{evidence ? evidence.name : 'Add a screenshot'}</strong><small>{evidence ? `${(evidence.size/1024/1024).toFixed(1)} MB · click to replace` : 'PNG, JPG, or WebP · up to 5 MB'}</small></span></button><input ref={fileRef} className="safety-visually-hidden" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e)=>{chooseFile(e.target.files?.[0]);e.target.value='';}}/>{evidence && <button type="button" className="safety-text-button" onClick={()=>{setEvidence(null);if(fileRef.current)fileRef.current.value='';}}>Remove screenshot</button>}</div>
        {error && <p className="safety-form-error" role="alert">{error}</p>}
        <div className="safety-dialog-actions"><button type="button" className="safety-secondary" onClick={()=>{setStep(0);setError('');}}>Back</button><button className="safety-primary" type="submit" disabled={busy || description.trim().length<8}>{busy?'Submitting…':'Submit report'}</button></div>
      </form>}
      {step===2 && <div className="safety-dialog-content safety-confirmation"><span className="safety-confirm-check">✓</span><p>Your report is private and is now in the moderation queue. You can follow its status in My reports.</p><div className="safety-case-code"><small>CASE REFERENCE</small><strong>#{caseId(created)}</strong></div><div className="safety-dialog-actions"><button type="button" className="safety-secondary" onClick={()=>{finish();onViewReports?.();}}>View my reports</button><button type="button" className="safety-primary" onClick={finish}>Done</button></div></div>}
    </section>
  </div>;
}
