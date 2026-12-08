import { describe, expect, it } from 'vitest';
import {
  digitsOnly,
  isValidIndianMobile,
  isValidHallTicket,
  isValidFullName,
  isPasswordStrong,
  passwordRuleStatus,
  passwordStrengthLabel,
  isAcceptedIdCardFile,
  OTP_LENGTH,
} from '../validators';

describe('digitsOnly', () => {
  it('strips non-digits', () => {
    expect(digitsOnly('+91 98765-43210')).toBe('919876543210');
    expect(digitsOnly('abc123def')).toBe('123');
  });
});

describe('isValidIndianMobile', () => {
  it('accepts 10-digit numbers starting 6-9', () => {
    expect(isValidIndianMobile('9876543210')).toBe(true);
  });
  it('rejects short, prefixed, or invalid-start numbers', () => {
    expect(isValidIndianMobile('1234567890')).toBe(false);
    expect(isValidIndianMobile('987654321')).toBe(false);
    expect(isValidIndianMobile('+919876543210')).toBe(false);
  });
});

describe('isValidHallTicket', () => {
  it('accepts typical hall tickets', () => {
    expect(isValidHallTicket('21a91a0501')).toBe(true);
    expect(isValidHallTicket('CSE/2021')).toBe(true);
  });
  it('rejects blanks and too-short values', () => {
    expect(isValidHallTicket('')).toBe(false);
    expect(isValidHallTicket('ab')).toBe(false);
  });
});

describe('isValidFullName', () => {
  it('accepts reasonable names', () => {
    expect(isValidFullName('Asha Rani')).toBe(true);
    expect(isValidFullName('  Jose  K ')).toBe(true);
  });
  it('rejects names without two letters or with digits', () => {
    expect(isValidFullName('A')).toBe(false);
    expect(isValidFullName('12345')).toBe(false);
  });
});

describe('password rules', () => {
  it('isPasswordStrong requires all five rules', () => {
    expect(isPasswordStrong('Str0ng!Pass')).toBe(true);
    expect(isPasswordStrong('short')).toBe(false);
    expect(isPasswordStrong('alllowercase1!')).toBe(false);
  });
  it('passwordRuleStatus reports each rule', () => {
    const status = passwordRuleStatus('Ab1!');
    expect(status.find((r) => r.key === 'length').met).toBe(false);
    expect(status.find((r) => r.key === 'uppercase').met).toBe(true);
  });
  it('passwordStrengthLabel buckets strength', () => {
    expect(passwordStrengthLabel('').level).toBe(0);
    expect(passwordStrengthLabel('Ab1!xyz9').label).toBe('Strong');
    expect(passwordStrengthLabel('abcdefgh').label).toBe('Weak');
  });
});

describe('isAcceptedIdCardFile', () => {
  it('accepts png/jpeg within size limit', () => {
    const file = { name: 'id.png', type: 'image/png', size: 1024 };
    expect(isAcceptedIdCardFile(file)).toBe(true);
  });
  it('rejects wrong type or oversize', () => {
    expect(isAcceptedIdCardFile({ name: 'id.gif', type: 'image/gif', size: 10 })).toBe(false);
    expect(isAcceptedIdCardFile({ name: 'id.png', type: 'image/png', size: 6 * 1024 * 1024 })).toBe(false);
  });
});

describe('OTP_LENGTH', () => {
  it('expects 6 digits', () => {
    expect(OTP_LENGTH).toBe(6);
  });
});
