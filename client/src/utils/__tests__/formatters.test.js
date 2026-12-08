import { describe, expect, it } from 'vitest';
import {
  formatPrice,
  formatSeconds,
  formatFileSize,
  formatRelativeTime,
} from '../formatters';

describe('formatPrice', () => {
  it('formats INR with no fraction digits', () => {
    expect(formatPrice(1200)).toBe('₹1,200');
  });
});

describe('formatSeconds', () => {
  it('zero-pads minutes and seconds', () => {
    expect(formatSeconds(0)).toBe('00:00');
    expect(formatSeconds(65)).toBe('01:05');
    expect(formatSeconds(600)).toBe('10:00');
  });
  it('clamps negatives to zero', () => {
    expect(formatSeconds(-5)).toBe('00:00');
  });
});

describe('formatFileSize', () => {
  it('formats bytes, KB and MB', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2 KB');
    expect(formatFileSize(3 * 1024 * 1024)).toBe('3.0 MB');
  });
  it('returns empty for nullish', () => {
    expect(formatFileSize(null)).toBe('');
    expect(formatFileSize(undefined)).toBe('');
  });
});

describe('formatRelativeTime', () => {
  it('returns empty for invalid input', () => {
    expect(formatRelativeTime('')).toBe('');
    expect(formatRelativeTime('not-a-date')).toBe('');
  });
  it('reports recent times as Just now', () => {
    const iso = new Date(Date.now() - 10 * 1000).toISOString();
    expect(formatRelativeTime(iso)).toBe('Just now');
  });
  it('reports larger units', () => {
    const iso = new Date(Date.now() - 3 * 3600 * 1000).toISOString();
    expect(formatRelativeTime(iso)).toBe('3 hours ago');
  });
});
