export default function TextField({
  id,
  label,
  value,
  onChange,
  error,
  placeholder,
  autoComplete,
  maxLength,
  autoFocus,
  hint,
}) {
  return (
    <div className="cc-field">
      <label htmlFor={id} className="cc-field-label">{label}</label>
      <div className={`cc-input-shell${error ? ' cc-input-invalid' : ''}`}>
        <input
          id={id}
          name={id}
          className="cc-input"
          type="text"
          placeholder={placeholder}
          autoComplete={autoComplete}
          maxLength={maxLength}
          autoFocus={autoFocus}
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      {error && <p id={`${id}-error`} className="cc-field-error" role="alert">{error}</p>}
      {!error && hint && <p id={`${id}-hint`} className="cc-field-hint">{hint}</p>}
    </div>
  );
}
