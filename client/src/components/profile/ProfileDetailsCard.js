import { useEffect, useId, useRef, useState } from 'react';
import { EditIcon, LockIcon, CheckIcon } from '../icons';
import Select from '../common/Select';
import { getErrorMessage, getFieldErrors } from '../../utils/apiError';

const BIO_MAX = 160;
const YEARS = [1, 2, 3, 4];
const PHONE_RE = /^[6-9]\d{9}$/;

// Normalised once so the +91 prefix in the UI is never doubled up by the
// stored E.164 value (the API keeps the country code, the field shows 10 digits).
const digits = (value) => String(value || '').replace(/^\+91/, '').replace(/\D/g, '').slice(0, 10);

const build = (p) => ({
  full_name: p.full_name || '',
  phone: digits(p.phone),
  department_id: p.department?.id || '',
  year_of_study: p.year_of_study ? String(p.year_of_study) : '',
  bio: p.bio || '',
});

const differs = (a, b) => Object.keys(a).some((k) => String(a[k] ?? '') !== String(b[k] ?? ''));

/**
 * Profile details: a read-only key/value grid that swaps into controlled inputs.
 *
 * Email is never editable here — it is the SSO-verified college address, and the
 * API rejects it too. Everything else validates client-side first so the user
 * never round-trips just to learn a name is blank.
 */
export default function ProfileDetailsCard({ profile, departments, onSave, onToast, autoEdit = false }) {
  const uid = useId();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(() => build(profile));
  const [baseline, setBaseline] = useState(() => build(profile));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const nameRef = useRef(null);
  const autoEditConsumed = useRef(false);

  useEffect(() => {
    if (editing) return;
    const fresh = build(profile);
    setForm(fresh);
    setBaseline(fresh);
  }, [profile, editing]);

  useEffect(() => {
    if (editing) nameRef.current?.focus();
  }, [editing]);

  const dirty = editing && differs(form, baseline);

  const change = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: name === 'phone' ? digits(value) : value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: '' } : prev));
  };

  const validate = () => {
    const next = {};
    const name = form.full_name.trim();
    if (!name) next.full_name = 'Full name is required.';
    else if (name.length < 2) next.full_name = 'That name looks too short.';
    if (form.phone && !PHONE_RE.test(form.phone)) next.phone = 'Enter a 10-digit Indian mobile number.';
    if (form.bio.length > BIO_MAX) next.bio = `Keep the bio under ${BIO_MAX} characters.`;
    return next;
  };

  const startEdit = () => {
    setErrors({});
    setEditing(true);
  };

  useEffect(() => {
    if (autoEdit && !editing && !autoEditConsumed.current) {
      autoEditConsumed.current = true;
      setErrors({});
      setEditing(true);
    }
  }, [autoEdit, editing]);

  const cancel = () => {
    setForm(baseline);
    setErrors({});
    setEditing(false);
  };

  // Escape leaves edit mode from anywhere in the card (inputs included).
  const onKeyDown = (event) => {
    if (event.key === 'Escape' && editing) {
      event.stopPropagation();
      cancel();
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      await onSave({
        full_name: form.full_name.trim(),
        department_id: form.department_id || null,
        year_of_study: form.year_of_study ? Number(form.year_of_study) : null,
        bio: form.bio.trim() || null,
      });
      setEditing(false);
      onToast?.success('Profile updated.');
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      setErrors(fieldErrors);
      onToast?.error(
        Object.keys(fieldErrors).length
          ? 'Please fix the highlighted fields.'
          : getErrorMessage(error, 'Your profile could not be saved.'),
      );
    } finally {
      setSaving(false);
    }
  };

  const rows = [
    { key: 'full_name', label: 'Full name', value: profile.full_name },
    { key: 'email', label: 'College email', value: profile.email, locked: true },
    { key: 'phone', label: 'Phone number', value: profile.phone, mono: true },
    { key: 'department', label: 'Department', value: profile.department?.name },
    { key: 'year', label: 'Year of study', value: profile.year_of_study ? `Year ${profile.year_of_study}` : null },
  ];

  const fieldError = (name) => errors[name] && (
    <span className="cc-pg-field-error" id={`${uid}-${name}-err`} role="alert">{errors[name]}</span>
  );
  const aria = (name) => ({
    id: `${uid}-${name}`,
    name,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `${uid}-${name}-err` : undefined,
  });

  return (
    <section className="cc-pg-card cc-pg-details" aria-label="Profile details" onKeyDown={onKeyDown}>
      <header className="cc-pg-card-head">
        <div>
          <h2>Profile details</h2>
          <p>What buyers and sellers see before they message you.</p>
        </div>
        {!editing && (
          <button type="button" className="cc-ui-btn ghost sm" onClick={startEdit}>
            <EditIcon width={14} height={14} aria-hidden="true" /> Edit profile
          </button>
        )}
      </header>

      {!editing ? (
        <dl className="cc-pg-kv">
          {rows.map(({ key, label, value, locked, mono }) => (
            <div key={key} className="cc-pg-kv-row">
              <dt>
                {label}
                {locked && (
                  <span className="cc-pg-lock" title="Verified via campus SSO">
                    <LockIcon width={10} height={10} aria-hidden="true" /> Locked
                  </span>
                )}
              </dt>
              <dd className={mono ? 'is-mono' : undefined}>{value || <em>Not added</em>}</dd>
            </div>
          ))}
          <div className="cc-pg-kv-row is-wide">
            <dt>Bio</dt>
            <dd>{profile.bio || <em>Add a short bio so buyers know who they are dealing with.</em>}</dd>
          </div>
        </dl>
      ) : (
        <form className="cc-pg-form" onSubmit={submit} noValidate>
          <div className="cc-pg-form-grid">
            <label className="cc-pg-field" htmlFor={`${uid}-full_name`}>
              <span className="cc-pg-label">Full name</span>
              <input
                {...aria('full_name')}
                ref={nameRef}
                className="cc-ui-input"
                value={form.full_name}
                onChange={change}
                maxLength={120}
                autoComplete="name"
              />
              {fieldError('full_name')}
            </label>

            <label className="cc-pg-field" htmlFor={`${uid}-email`}>
              <span className="cc-pg-label">
                College email
                <span className="cc-pg-lock" title="Verified via campus SSO">
                  <LockIcon width={10} height={10} aria-hidden="true" /> SSO
                </span>
              </span>
              <input
                id={`${uid}-email`}
                className="cc-ui-input is-readonly"
                value={profile.email || '—'}
                readOnly
                aria-readonly="true"
                tabIndex={0}
              />
              <span className="cc-pg-hint">Locked to your verified campus identity.</span>
            </label>

            <label className="cc-pg-field" htmlFor={`${uid}-phone`}>
              <span className="cc-pg-label">Phone number</span>
              <span className={`cc-pg-phone${errors.phone ? ' has-error' : ''}`}>
                <span className="cc-pg-phone-prefix" aria-hidden="true">+91</span>
                <input
                  {...aria('phone')}
                  className="cc-ui-input"
                  inputMode="numeric"
                  value={form.phone}
                  onChange={change}
                  placeholder="98765 43210"
                  autoComplete="tel-national"
                />
              </span>
              {fieldError('phone')}
            </label>

            <label className="cc-pg-field" htmlFor={`${uid}-department_id`}>
              <span className="cc-pg-label">Department</span>
              <Select
                {...aria('department_id')}
                triggerClassName="cc-ui-select"
                value={form.department_id}
                options={[
                  { value: '', label: departments.length === 0 ? 'Not available' : 'Select a department' },
                  ...departments.map((department) => ({ value: department.id, label: department.name })),
                ]}
                onChange={change}
                disabled={departments.length === 0}
              />
              {fieldError('department_id')}
            </label>

            <label className="cc-pg-field" htmlFor={`${uid}-year_of_study`}>
              <span className="cc-pg-label">Year of study</span>
              <Select
                {...aria('year_of_study')}
                triggerClassName="cc-ui-select"
                value={form.year_of_study}
                options={[{ value: '', label: 'Select year' }, ...YEARS.map((year) => ({ value: year, label: `Year ${year}` }))]}
                onChange={change}
              />
              {fieldError('year_of_study')}
            </label>
          </div>

          <label className="cc-pg-field is-full" htmlFor={`${uid}-bio`}>
            <span className="cc-pg-label">
              Bio
              <span className={`cc-pg-counter${form.bio.length > BIO_MAX - 20 ? ' is-near' : ''}`}>
                {form.bio.length}/{BIO_MAX}
              </span>
            </span>
            <textarea
              {...aria('bio')}
              className="cc-ui-textarea cc-pg-textarea"
              value={form.bio}
              onChange={change}
              maxLength={BIO_MAX}
              rows={3}
              placeholder="Two lines on what you study and what you sell."
            />
            {fieldError('bio')}
          </label>

          <div className="cc-pg-form-actions">
            <span className="cc-pg-hint">{dirty ? 'You have unsaved changes.' : 'No changes yet.'}</span>
            <div className="cc-pg-btns">
              <button type="button" className="cc-ui-btn ghost" onClick={cancel} disabled={saving}>Cancel</button>
              <button type="submit" className="cc-ui-btn" disabled={saving || !dirty}>
                {saving ? <><span className="cc-pg-spinner" aria-hidden="true" /> Saving…</> : <><CheckIcon width={15} height={15} aria-hidden="true" /> Save changes</>}
              </button>
            </div>
          </div>
        </form>
      )}
    </section>
  );
}
