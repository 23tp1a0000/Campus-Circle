import api from './api';

export const browseListings = (params = {}) =>
  api.get('/listings', { params: clean(params) }).then((r) => r.data);
export const myListings = (params = {}) =>
  api.get('/listings/mine', { params: clean(params) }).then((r) => r.data);
export const myListingsOverview = () =>
  api.get('/listings/mine/overview').then((r) => r.data);
export const getListing = (id) => api.get(`/listings/${id}`).then((r) => r.data);
export const getRelatedListings = (id) => api.get(`/listings/${id}/related`).then((r) => r.data);

export function createListing(values, files = [], { onProgress } = {}) {
  const fd = new FormData();
  Object.entries(values).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') fd.append(k, typeof v === 'boolean' ? String(v) : v);
  });
  files.forEach((f) => fd.append('images', f));
  return api.post('/listings', fd, progressConfig(onProgress)).then((r) => r.data);
}
export const updateListing = (id, patch) => api.patch(`/listings/${id}`, patch).then((r) => r.data);
export const deleteListing = (id) => api.delete(`/listings/${id}`).then((r) => r.data);

export function addListingImages(id, files, { onProgress } = {}) {
  const fd = new FormData();
  files.forEach((f) => fd.append('images', f));
  return api.post(`/listings/${id}/images`, fd, progressConfig(onProgress)).then((r) => r.data);
}
export const removeListingImage = (id, mediaId) =>
  api.delete(`/listings/${id}/images/${mediaId}`).then((r) => r.data);
export const setPrimaryImage = (id, mediaId) =>
  api.put(`/listings/${id}/images/${mediaId}/primary`).then((r) => r.data);
export const getPublicProfile = (userId) => api.get(`/users/${userId}`).then((r) => r.data);

function clean(p) {
  return Object.fromEntries(Object.entries(p).filter(([, v]) => v !== '' && v !== undefined && v !== null));
}

function progressConfig(onProgress) {
  if (!onProgress) return undefined;
  return {
    onUploadProgress: (e) => {
      if (e.total) onProgress(Math.min(100, Math.round((e.loaded / e.total) * 100)));
    },
  };
}
