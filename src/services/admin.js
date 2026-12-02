import { api } from './api.js';
import { fetchAllPages } from './pagination.js';

const payload = (response) => response.data.data;

export const getAdminSummary = () => api.get('/admin/summary').then(payload);
export const getDeletionRequests = () => api.get('/admin/deletion-requests').then(payload);
export const searchAdminUsers = (search) => api.get('/admin/users', { params: { search } }).then(payload);
export const promoteUserToAdmin = (id) => api.post(`/admin/users/${id}/promote`).then(payload);
export const deleteUserAccount = (id) => api.delete(`/admin/users/${id}`).then(payload);
export const getAdminFeedback = () => fetchAllPages('/admin/feedback');
export const setFeedbackStatus = (id, status) =>
  api.patch(`/admin/feedback/${id}`, { status }).then(payload);
export const getAdminAudit = () => fetchAllPages('/admin/audit', { limit: 100 });
export const pruneStaleData = () => api.post('/admin/maintenance/prune').then(payload);
