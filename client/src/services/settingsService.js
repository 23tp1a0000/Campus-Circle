import api from './api';

export const listMyBlocks = () => api.get('/users/me/blocks').then((response) => response.data);
export const requestCollegeEmailOtp = (email) => api.post('/users/me/college-email/send-otp', { email }).then((response) => response.data);
export const verifyCollegeEmailOtp = (email, code) => api.post('/users/me/college-email/verify-otp', { email, code }).then((response) => response.data);
export const createSafetyReport = (payload) => api.post('/safety/reports', payload).then((response) => response.data);
export const downloadAccountData = () => api.get('/users/me/export', { responseType: 'blob' }).then((response) => response.data);
