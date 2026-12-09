import api from './api';

export const listConversations = () => api.get('/conversations').then((r) => r.data);
export const getConversation = (id) => api.get(`/conversations/${id}`).then((r) => r.data);
export const getConversationInfo = (id) => api.get(`/conversations/${id}/info`).then((r) => r.data);
export const startConversation = (listingId) =>
  api.post('/conversations', { listing_id: listingId }).then((r) => r.data);
export const listMessages = (id, after) =>
  api.get(`/conversations/${id}/messages`, { params: after ? { after } : {} }).then((r) => r.data);
export const sendMessage = (id, text) =>
  api.post(`/conversations/${id}/messages`, { text }).then((r) => r.data);
export const sendMessageAttachment = (id, file, kind) => {
  const data = new FormData();
  data.append('file', file);
  return api.post(`/conversations/${id}/messages/attachments`, data, { params: { kind } }).then((r) => r.data);
};
export const markConversationRead = (id) => api.post(`/conversations/${id}/read`).then((r) => r.data);
export const unreadMessageCount = () => api.get('/conversations/unread-count').then((r) => r.data);

// ---- message + conversation management ----
// scope: 'me' (hide from my view) | 'everyone' (unsend; sender only, returns the tombstone)
export const deleteMessage = (convId, msgId, scope = 'me') =>
  api.delete(`/conversations/${convId}/messages/${msgId}`, { params: { scope } }).then((r) => r.data || null);
export const deleteConversation = (id) => api.delete(`/conversations/${id}`).then(() => true);
export const muteConversation = (id) => api.post(`/conversations/${id}/mute`).then((r) => r.data);
export const unmuteConversation = (id) => api.delete(`/conversations/${id}/mute`).then((r) => r.data);
export const blockUser = (userId) => api.post(`/users/${userId}/block`).then((r) => r.data);
export const unblockUser = (userId) => api.delete(`/users/${userId}/block`).then((r) => r.data);
export const listBlockedUsers = () => api.get('/users/me/blocks').then((r) => r.data);
