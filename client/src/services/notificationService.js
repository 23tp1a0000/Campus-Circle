import api from './api';

export const listNotifications = (params = {}) => api.get('/notifications', { params }).then((r) => r.data);
export const unreadNotificationCount = () => api.get('/notifications/unread-count').then((r) => r.data);
export const markNotificationRead = (id) => api.post(`/notifications/${id}/read`).then((r) => r.data);
export const markAllNotificationsRead = () => api.post('/notifications/read-all').then((r) => r.data);
export const deleteNotification = (id) => api.delete(`/notifications/${id}`).then((r) => r.data);
export const deleteAllNotifications = () => api.delete('/notifications').then((r) => r.data);
