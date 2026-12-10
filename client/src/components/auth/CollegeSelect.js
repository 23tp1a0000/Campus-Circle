import Select from '../common/Select';

export default function CollegeSelect({ id = 'college', value, onChange, colleges, loading, error, disabled }) {
  const empty = !loading && colleges.length === 0;
  return (
    <div className="cc-field">
      <label htmlFor={id} className="cc-field-label">College Name</label>
      <div className={`cc-input-shell${error ? ' cc-input-invalid' : ''}`}>
        <Select
          id={id}
          name={id}
          triggerClassName="cc-input"
          value={value}
          options={[
            { value: '', label: loading ? 'Loading colleges…' : 'Select your college' },
            ...colleges.map((college) => ({
              value: college.id,
              label: `${college.name}${college.city ? ` — ${college.city}` : ''}`,
            })),
          ]}
          disabled={disabled || loading || empty}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : empty ? `${id}-empty` : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
      {error && <p id={`${id}-error`} className="cc-field-error" role="alert">{error}</p>}
      {empty && (
        <p id={`${id}-empty`} className="cc-field-hint">
          No colleges are currently available for registration. Please check back soon.
        </p>
      )}
    </div>
  );
}
