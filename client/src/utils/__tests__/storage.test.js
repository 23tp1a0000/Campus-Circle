import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearLegacyAccessToken } from '../storage';

describe('legacy access-token cleanup', () => {
  let values;
  let originalWindow;

  beforeEach(() => {
    values = new Map();
    originalWindow = globalThis.window;
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { localStorage: {
        removeItem: (key) => values.delete(key),
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
      } },
    });
  });

  afterEach(() => {
    if (originalWindow === undefined) delete globalThis.window;
    else Object.defineProperty(globalThis, 'window', { configurable: true, value: originalWindow });
  });

  it('removes the old JWT key but preserves unrelated application preferences', () => {
    window.localStorage.setItem('cc_access_token', 'old-sensitive-jwt');
    window.localStorage.setItem('cc_listing_view', 'grid');

    clearLegacyAccessToken();

    expect(window.localStorage.getItem('cc_access_token')).toBeNull();
    expect(window.localStorage.getItem('cc_listing_view')).toBe('grid');
  });
});
