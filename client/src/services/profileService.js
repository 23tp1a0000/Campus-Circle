// Everything the Profile page needs, on top of the core get/update-current-user
// calls in userService.js (which AuthContext and Settings also depend on).
//
// Every call falls back to typed demo data when the API is unreachable, so the
// screen renders and stays fully interactive out of the box. The fallback is
// marked with `__demo` so the UI can say so honestly instead of pretending.
import api from './api';
import { getCurrentUser, updateCurrentUser } from './userService';

/** @typedef {Object} UserProfile
 *  @property {string} id
 *  @property {string} full_name
 *  @property {string} username
 *  @property {string} phone
 *  @property {string|null} email
 *  @property {string|null} profile_image_url
 *  @property {{id:string,name:string,short_name?:string}|null} college
 *  @property {{id:string,name:string}|null} department
 *  @property {number|null} year_of_study
 *  @property {string|null} bio
 *  @property {'VERIFIED'|'PENDING'|'REJECTED'|'UNVERIFIED'} verification_status
 *  @property {boolean} is_verified
 */

/** @typedef {Object} ListingSummary
 *  @property {string} id
 *  @property {string} title
 *  @property {number} price
 *  @property {'ACTIVE'|'SOLD'|'RESERVED'} status
 *  @property {string|null} primary_image_url
 *  @property {string} created_at
 */

export const DEMO_PROFILE = {
  id: 'demo-profile',
  full_name: 'Aarav Menon',
  username: 'demo_seller',
  phone: '+919876500001',
  email: 'aarav.menon@example.edu',
  profile_image_url: null,
  college: { id: 'demo-college', name: 'Example Engineering College', short_name: 'EEC' },
  department: { id: 'demo-dept', name: 'Electronics and Communication Engineering' },
  year_of_study: 4,
  bio: 'Final-year ECE student. Selling gear I no longer use — everything is kept clean and I reply within the hour between classes.',
  verification_status: 'VERIFIED',
  is_verified: true,
  __demo: true,
};

const DEMO_LISTINGS = [
  { id: 'demo-l1', title: 'Spiral Notebook Set — 5 Books, 200 Pages Each', price: 320, status: 'ACTIVE', primary_image_url: null, created_at: new Date(Date.now() - 864e5).toISOString() },
  { id: 'demo-l2', title: 'Engineering Drawing Kit — Complete Instrument Box', price: 380, status: 'ACTIVE', primary_image_url: null, created_at: new Date(Date.now() - 2 * 864e5).toISOString() },
  { id: 'demo-l3', title: 'Casio FX-991CW ClassWiz Scientific Calculator', price: 1150, status: 'SOLD', primary_image_url: null, created_at: new Date(Date.now() - 4 * 864e5).toISOString() },
];

export const DEMO_SUMMARY = {
  total_listings: 34,
  active_listings: 31,
  sold_listings: 2,
  saved_items: 0,
  ratings_count: 0,
  rating_average: null,
  latest_listings: DEMO_LISTINGS,
  __demo: true,
};

const DEMO_DEPARTMENTS = [
  'Chemical Engineering',
  'Civil Engineering',
  'Computer Science and Engineering',
  'Electrical and Electronics Engineering',
  'Electronics and Communication Engineering',
  'Information Technology',
  'Mechanical Engineering',
].map((name, i) => ({ id: `demo-dept-${i}`, name }));

/**
 * A dead network (no HTTP response at all) is the case the demo fallback exists
 * for. A 401/403 means "your session expired" and must never be papered over
 * with fake data — the authenticated shell handles that itself.
 */
const isOffline = (error) => !error?.response || error.response.status >= 500;
const offline = (fallback) => (error) => (isOffline(error) ? { ...fallback, __demo: true } : Promise.reject(error));

/** GET /users/me */
export const getProfile = () =>
  getCurrentUser()
    .then((data) => ({ ...data, __demo: false }))
    .catch(offline(DEMO_PROFILE));

/** PATCH /users/me — real call. Throws so the form can surface field errors. */
export const saveProfile = (payload) => updateCurrentUser(payload).then((data) => ({ ...data, __demo: false }));

/** GET /users/me/summary */
export const getProfileSummary = () =>
  api.get('/users/me/summary').then((r) => ({ ...r.data, __demo: false })).catch(offline(DEMO_SUMMARY));

/** GET /users/me/departments */
export const getDepartments = () =>
  api.get('/users/me/departments').then((r) => r.data).catch((error) => {
    if (!isOffline(error)) throw error;
    return DEMO_DEPARTMENTS.map((d) => ({ ...d }));
  });

/**
 * POST /users/me/photo — multipart upload with real progress.
 * Returns the updated profile, exactly like the endpoint.
 */
export const uploadAvatar = (file, { onProgress } = {}) => {
  const body = new FormData();
  body.append('file', file);
  return api
    .post('/users/me/photo', body, {
      onUploadProgress: ({ loaded, total }) => {
        if (onProgress && total) onProgress(Math.round((loaded / total) * 100));
      },
    })
    .then((r) => ({ ...r.data, __demo: false }));
};

/** DELETE /users/me/photo */
export const removeAvatar = () => api.delete('/users/me/photo').then((r) => ({ ...r.data, __demo: false }));

// The college-ID evidence is never a public URL — it is fetched through this
// authenticated endpoint as bytes and turned into a short-lived local object
// URL for display. Callers must revokeObjectURL it when done (see Profile).
export const fetchMyCollegeIdObjectUrl = (side = 'front') =>
  api
    .get(`/users/me/college-id${side === 'back' ? '/back' : ''}`, { responseType: 'blob' })
    .then((r) => URL.createObjectURL(r.data));

export const submitMyCollegeId = (frontFile, backFile) => {
  const body = new FormData();
  body.append('front_file', frontFile);
  body.append('back_file', backFile);
  return api.put('/users/me/college-id', body).then((r) => r.data);
};
