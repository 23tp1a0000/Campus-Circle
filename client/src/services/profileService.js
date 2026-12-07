// profileService: everything the Profile page needs beyond the core
// get/update-current-user calls already provided by userService.js (which
// AuthContext and Settings also depend on — kept there, not duplicated here).
import api from './api';

export const getMyDepartments = () => api.get('/users/me/departments').then((r) => r.data);

export const getMyProfileSummary = () => api.get('/users/me/summary').then((r) => r.data);

export const uploadProfilePhoto = (file, { onProgress } = {}) => {
  const formData = new FormData();
  formData.append('file', file);
  return api
    .post('/users/me/photo', formData, {
      onUploadProgress: onProgress
        ? (event) => {
            if (!event.total) return;
            onProgress(Math.round((event.loaded / event.total) * 100));
          }
        : undefined,
    })
    .then((r) => r.data);
};

export const removeProfilePhoto = () => api.delete('/users/me/photo').then((r) => r.data);

// The college-ID evidence is never a public URL — it is fetched through this
// authenticated endpoint as bytes and turned into a short-lived local object
// URL for display. Callers must revokeObjectURL it when done (see Profile).
export const fetchMyCollegeIdObjectUrl = (side = 'front') =>
  api
    .get(`/users/me/college-id${side === 'back' ? '/back' : ''}`, { responseType: 'blob' })
    .then((r) => URL.createObjectURL(r.data));

export const submitMyCollegeId = (frontFile, backFile) => {
  const formData = new FormData();
  formData.append('front_file', frontFile);
  formData.append('back_file', backFile);
  return api.put('/users/me/college-id', formData).then((r) => r.data);
};
