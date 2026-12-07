import axios from 'axios';
import { getAccessToken } from '../utils/storage';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

const api = axios.create({ baseURL: API_BASE_URL });

// Attach the signed-in user's access token by default. A call that needs a
// registration or password-reset token instead passes its own Authorization
// header explicitly, which always wins (see authService.js).
api.interceptors.request.use((config) => {
  if (!config.headers?.Authorization) {
    const token = getAccessToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Authentication is intentionally explicit: only the user pressing "Log out"
// will clear the stored token. This prevents navigation to Safety/Help/Support
// pages from silently signing the user out because of a transient 401 from a
// protected API or an unrelated backend response.
api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(error)
);

export function withBearer(token) {
  return { headers: { Authorization: `Bearer ${token}` }, __explicitAuth: true };
}

export default api;
