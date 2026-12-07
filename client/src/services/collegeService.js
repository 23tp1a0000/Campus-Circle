import api from './api';

export const listColleges = () => api.get('/colleges').then((r) => r.data);
