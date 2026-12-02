import { api } from './api.js';
import { fetchAllPages } from './pagination.js';

const payload = (response) => response.data.data;

export const getSessions = () => fetchAllPages('/timer/sessions');
export const getRecentSessions = (limit = 10) =>
  api.get('/timer/sessions', { params: { limit } }).then(payload);
export const saveSession = (values, headers) => api.post('/timer/sessions', values, { headers }).then(payload);
export const deleteSession = (id) => api.delete(`/timer/sessions/${id}`).then(payload);
export const clearSessions = () => api.delete('/timer/sessions').then(payload);
export const getAnalytics = () => api.get('/analytics/overview').then(payload);
