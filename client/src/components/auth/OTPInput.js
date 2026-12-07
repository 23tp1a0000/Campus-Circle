import { useEffect, useRef } from 'react';
import { OTP_LENGTH } from '../../utils/validators';

export default function OTPInput({ value, onChange, error, disabled }) {
  const refs = useRef([]);
  const digits = value.split('').concat(Array(OTP_LENGTH).fill('')).slice(0, OTP_LENGTH);

  useEffect(() => {
    refs.current[0]?.focus();
  }, []);

  const setDigit = (index, char) => {
    const next = digits.slice();
    next[index] = char;
    onChange(next.join(''));
  };

  const handleChange = (index, raw) => {
    const char = raw.replace(/\D/g, '').slice(-1);
    setDigit(index, char);
    if (char && index < OTP_LENGTH - 1) refs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted.padEnd(OTP_LENGTH, '').slice(0, OTP_LENGTH).trimEnd());
    const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1);
    refs.current[focusIndex]?.focus();
  };

  return (
    <div className="cc-field">
      <label className="cc-field-label" htmlFor="otp-0">Enter the 6-digit code</label>
      <div className="cc-otp-row" role="group" aria-describedby={error ? 'otp-error' : undefined}>
        {digits.map((digit, index) => (
          <input
            key={index}
            id={`otp-${index}`}
            ref={(el) => (refs.current[index] = el)}
            className={`cc-otp-box${error ? ' cc-input-invalid' : ''}`}
            type="text"
            inputMode="numeric"
            maxLength={1}
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            value={digit}
            disabled={disabled}
            aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
            aria-invalid={Boolean(error)}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
          />
        ))}
      </div>
      {error && <p id="otp-error" className="cc-field-error" role="alert">{error}</p>}
    </div>
  );
}
