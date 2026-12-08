import { useEffect, useRef, useState } from 'react';
import { OTP_LENGTH } from '../../utils/validators';
import { prefersReducedMotion } from '../landing/hooks';

/**
 * Glassmorphic OTP entry.
 *
 * Each cell is a frosted tile that lifts and glows while focused, shows a
 * travelling accent bar, and fires a short ripple when a digit lands. When all
 * six digits are filled the row locks into a "complete" state and emits a
 * success pulse, which is the moment the reference animation is built around.
 */
export default function OTPInput({ value, onChange, error, disabled }) {
  const refs = useRef([]);
  const [focusIndex, setFocusIndex] = useState(-1);
  const [ripple, setRipple] = useState({ index: -1, key: 0 });
  const digits = value.split('').concat(Array(OTP_LENGTH).fill('')).slice(0, OTP_LENGTH);
  const filled = digits.filter(Boolean).length;
  const complete = filled === OTP_LENGTH;

  useEffect(() => {
    refs.current[0]?.focus();
  }, []);

  const setDigit = (index, char) => {
    const next = digits.slice();
    next[index] = char;
    onChange(next.join('').replace(/\s/g, ''));
  };

  const pulse = (index) => {
    if (prefersReducedMotion()) return;
    setRipple({ index, key: Date.now() });
  };

  const handleChange = (index, raw) => {
    const char = raw.replace(/\D/g, '').slice(-1);
    setDigit(index, char);
    if (char) {
      pulse(index);
      if (index < OTP_LENGTH - 1) refs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      refs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      e.preventDefault();
      refs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted);
    refs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  };

  return (
    <div className="cc-field cc-otp-field">
      <label className="cc-field-label" htmlFor="otp-0">Enter the 6-digit code</label>
      <div
        className={`cc-otp-row${complete ? ' is-complete' : ''}${error ? ' is-invalid' : ''}`}
        role="group"
        aria-describedby={error ? 'otp-error' : undefined}
        style={{ '--filled': filled, '--focus': focusIndex }}
      >
        {digits.map((digit, index) => (
          <span
            className={`cc-otp-cell${digit ? ' has-digit' : ''}${focusIndex === index ? ' is-focused' : ''}`}
            key={index}
          >
            <input
              id={`otp-${index}`}
              ref={(el) => (refs.current[index] = el)}
              className="cc-otp-box"
              type="text"
              inputMode="numeric"
              maxLength={1}
              autoComplete={index === 0 ? 'one-time-code' : 'off'}
              value={digit}
              disabled={disabled}
              aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
              aria-invalid={Boolean(error)}
              onFocus={() => setFocusIndex(index)}
              onBlur={() => setFocusIndex((cur) => (cur === index ? -1 : cur))}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={handlePaste}
            />
            {ripple.index === index && (
              <i className="cc-otp-ripple" key={ripple.key} aria-hidden="true" />
            )}
          </span>
        ))}
      </div>
      <div className="cc-otp-meter" aria-hidden="true">
        <i style={{ transform: `scaleX(${filled / OTP_LENGTH})` }} />
      </div>
      {error && <p id="otp-error" className="cc-field-error" role="alert">{error}</p>}
    </div>
  );
}
