import { digitsOnly } from '../../utils/validators';

export default function PhoneInput({ id = 'phone', value, onChange, error, autoFocus, disabled }) {
  return (
    <div className="cc-field">
      <label htmlFor={id} className="cc-field-label">Mobile Number</label>
      <div className={`cc-input-shell${error ? ' cc-input-invalid' : ''}`}>
        <span className="cc-input-prefix">+91</span>
        <input
          id={id}
          name={id}
          className="cc-input"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="98765 43210"
          maxLength={10}
          value={value}
          autoFocus={autoFocus}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => onChange(digitsOnly(e.target.value).slice(0, 10))}
        />
      </div>
      {error && <p id={`${id}-error`} className="cc-field-error" role="alert">{error}</p>}
    </div>
  );
}
