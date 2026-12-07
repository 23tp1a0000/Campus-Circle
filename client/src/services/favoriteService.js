import api from './api';

export const listFavorites = () => api.get('/favorites').then((r) => r.data);
export const addFavorite = (listingId) => api.post(`/favorites/${listingId}`).then((r) => r.data);
export const removeFavorite = (listingId) => api.delete(`/favorites/${listingId}`).then((r) => r.data);
