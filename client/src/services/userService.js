import api from './api';

export const getCurrentUser = () => api.get('/users/me').then((r) => r.data);

export const updateCurrentUser = (payload) => api.patch('/users/me', payload).then((r) => r.data);

export const getNotificationPreferences = () => api.get('/users/me/preferences').then((r) => r.data);

export const updateNotificationPreferences = (payload) =>
  api.patch('/users/me/preferences', payload).then((r) => r.data);
