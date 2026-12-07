// Only the post-login ACCESS token ever touches persistent storage.
// Registration/reset tokens and all sensitive form data live in memory only
// (React state) so a leaked browser profile can't be used to resume or replay
// an in-progress signup or password reset.
const ACCESS_TOKEN_KEY = 'cc_access_token';

export const getAccessToken = () => {
  try {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setAccessToken = (token) => {
  try {
    localStorage.setItem(ACCESS_TOKEN_KEY, token);
  } catch {
    /* storage unavailable (private browsing, quota) — session stays in-memory for this tab */
  }
};

export const clearAccessToken = () => {
  try {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
  } catch {
    /* no-op */
  }
};
