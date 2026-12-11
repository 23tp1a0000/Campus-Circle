import api, { ensureCsrfToken, withBearer } from './api';

export { ensureCsrfToken };

// ---------------------------- Registration ---------------------------- //
export const sendRegistrationOtp = (phone) =>
  api.post('/auth/send-otp', { phone }).then((r) => r.data);

export const verifyRegistrationOtp = (phone, otp_code) =>
  api.post('/auth/verify-otp', { phone, otp_code }).then((r) => r.data);

export const getRegistrationSession = (registrationToken) =>
  api.get('/auth/register/session', withBearer(registrationToken)).then((r) => r.data);

export const uploadCollegeId = (registrationToken, file, onUploadProgress) => {
  const form = new FormData();
  form.append('file', file);
  return api
    .post('/auth/register/id-card', form, {
      ...withBearer(registrationToken),
      headers: { ...withBearer(registrationToken).headers, 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    })
    .then((r) => r.data);
};

export const removeCollegeId = (registrationToken) =>
  api.delete('/auth/register/id-card', withBearer(registrationToken)).then((r) => r.data);

export const completeRegistration = (registrationToken, payload) =>
  api.post('/auth/register', payload, withBearer(registrationToken)).then((r) => r.data);

// ------------------------------- Login --------------------------------- //
export const login = async (phone, password) => {
  await ensureCsrfToken();
  return api.post('/auth/login', { phone, password }).then((r) => r.data);
};

export const logout = () => api.post('/auth/logout').then((r) => r.data);

// --------------------------- Password reset ----------------------------- //
export const sendPasswordResetOtp = (phone) =>
  api.post('/auth/password-reset/send-otp', { phone }).then((r) => r.data);

export const verifyPasswordResetOtp = (phone, otp_code) =>
  api.post('/auth/password-reset/verify-otp', { phone, otp_code }).then((r) => r.data);

export const resetPassword = (resetToken, password, confirm_password) =>
  api
    .post('/auth/password-reset/complete', { password, confirm_password }, withBearer(resetToken))
    .then((r) => r.data);
