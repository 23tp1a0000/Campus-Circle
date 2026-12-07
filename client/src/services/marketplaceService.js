import api from './api';

export const getCategories = () => api.get('/categories').then((r) => r.data);
export const getColleges = () => api.get('/colleges').then((r) => r.data);
