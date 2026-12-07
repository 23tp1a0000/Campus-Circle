import { useState } from 'react';
import { EyeIcon, EyeOffIcon } from '../icons';

export default function PasswordInput({
  id,
  label = 'Password',
  value,
  onChange,
  error,
  autoComplete = 'new-password',
  placeholder = 'Enter your password',
  hideLabel = false,
  autoFocus = false,
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="cc-field">
      {!hideLabel && <label htmlFor={id} className="cc-field-label">{label}</label>}
      <div className={`cc-input-shell${error ? ' cc-input-invalid' : ''}`}>
        <input
          id={id}
          name={id}
          className="cc-input"
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          autoFocus={autoFocus}
          aria-label={hideLabel ? label : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          className="cc-input-icon-btn"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          {visible ? <EyeOffIcon width={19} height={19} /> : <EyeIcon width={19} height={19} />}
        </button>
      </div>
      {error && <p id={`${id}-error`} className="cc-field-error" role="alert">{error}</p>}
    </div>
  );
}
