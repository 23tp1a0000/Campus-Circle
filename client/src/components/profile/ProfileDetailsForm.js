import { useEffect, useRef, useState } from 'react';
import { EditIcon } from '../icons';
import { getErrorMessage, getFieldErrors } from '../../utils/apiError';

const BIO_MAX = 500;

const build = (p) => ({
  full_name: p.full_name || '',
  email: p.email || '',
  department_id: p.department?.id || '',
  year_of_study: p.year_of_study ?? '',
  bio: p.bio || '',
});
const differs = (a, b) => Object.keys(a).some((k) => String(a[k] ?? '') !== String(b[k] ?? ''));

export default function ProfileDetailsForm({ profile, departments, onSave }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(() => build(profile));
  const [baseline, setBaseline] = useState(() => build(profile));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });
  const firstRef = useRef(null);

  // Re-sync from the server copy whenever it changes and nothing is being edited.
  useEffect(() => {
    if (editing) return;
    const fresh = build(profile);
    setForm(fresh);
    setBaseline(fresh);
  }, [profile, editing]);

  useEffect(() => {
    if (editing) firstRef.current?.focus();
  }, [editing]);

  const dirty = editing && differs(form, baseline);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    setErrors((p) => (p[name] ? { ...p, [name]: '' } : p));
  };

  const validate = () => {
    const e = {};
    const name = form.full_name.trim();
    if (!name) e.full_name = 'Full name is required.';
    else if (name.length < 2) e.full_name = 'Full name looks too short.';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Enter a valid email address.';
    if (form.bio.length > BIO_MAX) e.bio = `Bio must be ${BIO_MAX} characters or fewer.`;
    return e;
  };

  const cancel = () => {
    if (dirty && !window.confirm('Discard your unsaved profile changes?')) return;
    setForm(baseline);
    setErrors({});
    setEditing(false);
  };

  const submit = async (event) => {
    event.preventDefault();
    const v = validate();
    setErrors(v);
    if (Object.keys(v).length) {
      setStatus({ type: 'error', message: 'Please fix the highlighted fields.' });
      return;
    }
    setSaving(true);
    setStatus({ type: '', message: '' });
    const payload = {
      full_name: form.full_name.trim(),
      email: form.email.trim() || null,
      department_id: form.department_id || null,
      year_of_study: form.year_of_study === '' ? null : Number(form.year_of_study),
      bio: form.bio.trim() || null,
    };
    try {
      await onSave(payload);
      setEditing(false);
      setStatus({ type: 'success', message: 'Profile updated successfully.' });
    } catch (error) {
      const fe = getFieldErrors(error);
      setErrors(fe);
      setStatus({ type: 'error', message: Object.keys(fe).length ? 'Please fix the highlighted fields.' : getErrorMessage(error, 'Your profile could not be saved.') });
    } finally {
      setSaving(false);
    }
  };

  const field = (name, label, control, hint) => (
    <div className="cc-ui-field">
      <label htmlFor={`pf_${name}`}>{label}</label>
      {control}
      {hint && !errors[name] && <span className="cc-ui-hint">{hint}</span>}
      {errors[name] && <span className="cc-ui-error" id={`pf_${name}_err`} role="alert">{errors[name]}</span>}
    </div>
  );
  const aria = (name) => ({ id: `pf_${name}`, name, 'aria-invalid': Boolean(errors[name]), 'aria-describedby': errors[name] ? `pf_${name}_err` : undefined });

  const deptName = profile.department?.name;

  return (
    <section className="cc-ui-card cc-pf-card" aria-label="Profile details">
      <div className="cc-pf-card-head">
        <div><h2>Profile details</h2><p>Keep your details current so buyers and sellers know who they&rsquo;re dealing with.</p></div>
        {!editing && (
          <button type="button" className="cc-ui-btn sm ghost" onClick={() => { setStatus({ type: '', message: '' }); setEditing(true); }}>
            <EditIcon width={15} height={15} aria-hidden="true" /> Edit
          </button>
        )}
      </div>

      <div aria-live="polite">
        {status.message && <div className={`cc-ui-alert ${status.type}`} role={status.type === 'error' ? 'alert' : 'status'}>{status.message}</div>}
      </div>

      {!editing ? (
        <dl className="cc-pf-view">
          <div><dt>Full name</dt><dd>{profile.full_name}</dd></div>
          <div><dt>Email</dt><dd>{profile.email || <em>Not added</em>}</dd></div>
          <div><dt>Phone</dt><dd>{profile.phone || <em>Not added</em>}</dd></div>
          <div><dt>Department</dt><dd>{deptName || <em>Not added</em>}</dd></div>
          <div><dt>Year of study</dt><dd>{profile.year_of_study ? `Year ${profile.year_of_study}` : <em>Not added</em>}</dd></div>
          <div className="wide"><dt>Bio</dt><dd>{profile.bio || <em>Add a short bio so other students know who they&rsquo;re buying from.</em>}</dd></div>
        </dl>
      ) : (
        <form onSubmit={submit} noValidate>
          <div className="cc-ui-row">
            {field('full_name', 'Full name', <input {...aria('full_name')} ref={firstRef} className="cc-ui-input" value={form.full_name} onChange={onChange} maxLength={150} required />)}
            {field('email', 'Email', <input {...aria('email')} className="cc-ui-input" type="email" value={form.email} onChange={onChange} maxLength={255} placeholder="you@example.com" />)}
            {field('department_id', 'Department',
              <select {...aria('department_id')} className="cc-ui-select" value={form.department_id} onChange={onChange} disabled={departments.length === 0}>
                <option value="">{departments.length === 0 ? 'Not available' : 'Select a department'}</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>, departments.length === 0 ? 'Available once your college is linked.' : null)}
            {field('year_of_study', 'Year of study',
              <select {...aria('year_of_study')} className="cc-ui-select" value={form.year_of_study} onChange={onChange}>
                <option value="">Add your year</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((y) => <option key={y} value={y}>Year {y}</option>)}
              </select>)}
          </div>
          {field('bio', 'Bio', <textarea {...aria('bio')} className="cc-ui-textarea" value={form.bio} onChange={onChange} maxLength={BIO_MAX} placeholder="Tell other students a little about you." />, `${form.bio.length}/${BIO_MAX}`)}
          <div className="cc-pf-form-foot">
            <span className="cc-ui-hint">{dirty ? 'You have unsaved changes.' : 'No changes yet.'}</span>
            <div className="cc-pf-btns">
              <button type="button" className="cc-ui-btn ghost" onClick={cancel} disabled={saving}>Cancel</button>
              <button type="submit" className="cc-ui-btn" disabled={saving || !dirty}>{saving ? 'Saving…' : 'Save changes'}</button>
            </div>
          </div>
        </form>
      )}
    </section>
  );
}
