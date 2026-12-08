import { describe, expect, it } from 'vitest';
import {
  getErrorMessage,
  getErrorCode,
  getFieldErrors,
  getStatus,
  getRetryAfterSeconds,
} from '../apiError';

describe('getErrorMessage', () => {
  it('returns plain string detail', () => {
    expect(getErrorMessage({ response: { data: { detail: 'Nope' } } })).toBe('Nope');
  });
  it('returns structured message', () => {
    expect(
      getErrorMessage({ response: { data: { detail: { code: 'x', message: 'Bad' } } } }),
    ).toBe('Bad');
  });
  it('returns first field message for 422 arrays', () => {
    expect(
      getErrorMessage({ response: { data: { detail: [{ field: 'title', message: 'Required' }] } } }),
    ).toBe('Required');
  });
  it('falls back to network message', () => {
    expect(getErrorMessage({ message: 'Network Error' })).toBe(
      'Unable to reach the server. Please check your connection and try again.',
    );
  });
  it('uses fallback when no detail', () => {
    expect(getErrorMessage({}, 'Fallback')).toBe('Fallback');
  });
});

describe('getErrorCode / getStatus', () => {
  it('reads code from structured detail', () => {
    expect(getErrorCode({ response: { data: { detail: { code: 'otp_invalid' } } } })).toBe('otp_invalid');
    expect(getErrorCode({ response: { data: { detail: 'str' } } })).toBeNull();
  });
  it('reads status', () => {
    expect(getStatus({ response: { status: 429 } })).toBe(429);
    expect(getStatus({})).toBeNull();
  });
});

describe('getFieldErrors', () => {
  it('maps field -> message', () => {
    const err = { response: { data: { detail: [
      { field: 'title', message: 'Required' },
      { field: 'price', message: 'Must be a number' },
    ] } } };
    expect(getFieldErrors(err)).toEqual({ title: 'Required', price: 'Must be a number' });
  });
  it('returns empty for non-array detail', () => {
    expect(getFieldErrors({ response: { data: { detail: 'str' } } })).toEqual({});
  });
});

describe('getRetryAfterSeconds', () => {
  it('parses retry-after header', () => {
    expect(getRetryAfterSeconds({ response: { headers: { 'retry-after': '30' } } })).toBe(30);
  });
  it('returns null when missing or invalid', () => {
    expect(getRetryAfterSeconds({ response: { headers: {} } })).toBeNull();
    expect(getRetryAfterSeconds({ response: { headers: { 'retry-after': 'abc' } } })).toBeNull();
  });
});
