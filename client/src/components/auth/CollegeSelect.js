export default function CollegeSelect({ id = 'college', value, onChange, colleges, loading, error, disabled }) {
  const empty = !loading && colleges.length === 0;
  return (
    <div className="cc-field">
      <label htmlFor={id} className="cc-field-label">College Name</label>
      <div className={`cc-input-shell${error ? ' cc-input-invalid' : ''}`}>
        <select
          id={id}
          name={id}
          className="cc-input"
          value={value}
          disabled={disabled || loading || empty}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : empty ? `${id}-empty` : undefined}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">{loading ? 'Loading colleges…' : 'Select your college'}</option>
          {colleges.map((college) => (
            <option key={college.id} value={college.id}>
              {college.name}
              {college.city ? ` — ${college.city}` : ''}
            </option>
          ))}
        </select>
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
