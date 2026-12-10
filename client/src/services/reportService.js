import api from './api';

export const createReport = (payload) => api.post('/reports', payload).then((r) => r.data);
export const createSafetyIncident = (formData) => api.post('/safety/incidents', formData).then((r) => r.data);
export const myReports = () => api.get('/reports/mine').then((r) => r.data);
export const adminListReports = (params = {}) => api.get('/admin/reports', { params }).then((r) => r.data);
export const adminUpdateReport = (id, payload) => api.patch(`/admin/reports/${id}`, payload).then((r) => r.data);
export const downloadReportEvidence = (id) => api.get(`/admin/reports/${id}/evidence`, { responseType: 'blob' }).then((r) => r.data);
