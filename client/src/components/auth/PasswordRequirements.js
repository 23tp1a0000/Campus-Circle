import { CheckIcon } from '../icons';
import { passwordRuleStatus, passwordStrengthLabel } from '../../utils/validators';

const STRENGTH_COLOR = { 1: 'var(--cc-danger)', 2: 'var(--cc-warning)', 3: 'var(--cc-success)' };

export default function PasswordRequirements({ password, showStrength = true }) {
  const rules = passwordRuleStatus(password);
  const { label, level } = passwordStrengthLabel(password);

  return (
    <>
      {showStrength && password && (
        <div className="cc-password-strength" aria-live="polite">
          <div className="cc-password-strength-track">
            <div
              className="cc-password-strength-fill"
              style={{ width: `${(level / 3) * 100}%`, background: STRENGTH_COLOR[level] }}
            />
          </div>
          <p className="cc-password-strength-label" style={{ color: STRENGTH_COLOR[level] }}>
            {label} password
          </p>
        </div>
      )}
      <div className="cc-requirements">
        <p className="cc-requirements-title">Password Requirements:</p>
        <div className="cc-requirements-grid">
          {rules.map((rule) => (
            <span key={rule.key} className={`cc-requirement${rule.met ? ' cc-requirement-met' : ''}`}>
              {rule.met && <CheckIcon />}
              {rule.label}
            </span>
          ))}
        </div>
      </div>
    </>
  );
}
