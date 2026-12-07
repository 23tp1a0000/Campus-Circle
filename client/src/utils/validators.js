// Mirrors server/src/utils/validation.py so the UI can give instant feedback.
// The backend re-validates everything independently — these rules are for UX only.

const INDIAN_MOBILE = /^[6-9]\d{9}$/;
const HALL_TICKET = /^[A-Za-z0-9][A-Za-z0-9/-]{3,19}$/;

export function digitsOnly(value) {
  return (value || '').replace(/\D/g, '');
}

export function isValidIndianMobile(local10) {
  return INDIAN_MOBILE.test(local10 || '');
}

export function isValidHallTicket(value) {
  return HALL_TICKET.test((value || '').trim());
}

export function isValidFullName(value) {
  const name = (value || '').trim().replace(/\s+/g, ' ');
  const letters = (name.match(/[A-Za-z]/g) || []).length;
  const allowed = /^[A-Za-z .'-]+$/.test(name);
  return name.length >= 2 && name.length <= 100 && letters >= 2 && allowed;
}

export const PASSWORD_RULES = [
  { key: 'length', label: '8+ characters', test: (p) => p.length >= 8 && p.length <= 128 },
  { key: 'uppercase', label: 'Uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { key: 'lowercase', label: 'Lowercase letter', test: (p) => /[a-z]/.test(p) },
  { key: 'number', label: 'One number', test: (p) => /\d/.test(p) },
  { key: 'special', label: 'Special character', test: (p) => /[^A-Za-z0-9]/.test(p) },
];

export function passwordRuleStatus(password) {
  const value = password || '';
  return PASSWORD_RULES.map((rule) => ({ ...rule, met: rule.test(value) }));
}

export function isPasswordStrong(password) {
  return passwordRuleStatus(password).every((rule) => rule.met);
}

export function passwordStrengthLabel(password) {
  const value = password || '';
  const metCount = passwordRuleStatus(value).filter((r) => r.met).length;
  if (!value) return { label: '', level: 0 };
  if (metCount <= 2) return { label: 'Weak', level: 1 };
  if (metCount <= 4) return { label: 'Medium', level: 2 };
  return { label: 'Strong', level: 3 };
}

export const OTP_LENGTH = 6;
export const ID_CARD_MAX_BYTES = 5 * 1024 * 1024;
export const ID_CARD_ACCEPTED_TYPES = ['image/png', 'image/jpeg'];

export function isAcceptedIdCardFile(file) {
  if (!file) return false;
  const extension = (file.name.split('.').pop() || '').toLowerCase();
  const typeOk = ID_CARD_ACCEPTED_TYPES.includes(file.type);
  const extOk = ['png', 'jpg', 'jpeg'].includes(extension);
  return typeOk && extOk && file.size > 0 && file.size <= ID_CARD_MAX_BYTES;
}
