// Legacy JWT persistence migration. Access tokens are now held exclusively in
// HttpOnly server cookies; this helper only removes the obsolete key without
// touching unrelated UI preferences stored by the application.
const LEGACY_ACCESS_TOKEN_KEY = 'cc_access_token';

export function clearLegacyAccessToken() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LEGACY_ACCESS_TOKEN_KEY);
  } catch {
    // Storage may be unavailable in private browsing; cookie auth is unaffected.
  }
}
