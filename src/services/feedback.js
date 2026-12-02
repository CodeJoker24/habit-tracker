import { api } from './api.js';

const payload = (response) => response.data.data;

export const getFeedback = () => api.get('/feedback').then(payload);
export const submitFeedback = (values) => api.post('/feedback', values).then(payload);
export const deleteFeedback = (id) => api.delete(`/feedback/${id}`).then(payload);
