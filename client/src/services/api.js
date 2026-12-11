import axios from 'axios';
import { clearLegacyAccessToken } from '../utils/storage';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
});

let csrfToken = null;
let csrfTokenExpiresAt = 0;
let csrfPromise = null;

export function clearCsrfToken() {
  csrfToken = null;
  csrfTokenExpiresAt = 0;
}

export function ensureCsrfToken() {
  if (csrfToken && Date.now() < csrfTokenExpiresAt - 30000) return Promise.resolve(csrfToken);
  if (!csrfPromise) {
    csrfPromise = api.get('/auth/csrf').then((response) => {
      csrfToken = response.data.csrf_token;
      csrfTokenExpiresAt = Date.now() + (response.data.expires_in || 3600) * 1000;
      return csrfToken;
    }).finally(() => { csrfPromise = null; });
  }
  return csrfPromise;
}

// Remove only the obsolete JWT key. Other unrelated UI preferences remain intact.
clearLegacyAccessToken();

api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toLowerCase();
  const unsafe = !['get', 'head', 'options', 'trace'].includes(method);
  const hasExplicitBearer = Boolean(config.headers?.Authorization || config.headers?.authorization);
  if (unsafe && !hasExplicitBearer) await ensureCsrfToken();
  if (unsafe && csrfToken && !hasExplicitBearer) {
    config.headers = config.headers || {};
    config.headers['X-CSRF-Token'] = csrfToken;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(error)
);

export function withBearer(token) {
  return { headers: { Authorization: `Bearer ${token}` }, __explicitAuth: true };
}

export default api;
