import { api } from './api.js';
import { fetchAllPages } from './pagination.js';

const payload = (response) => response.data.data;

export const getFeedback = () => fetchAllPages('/feedback');
export const submitFeedback = (values) => api.post('/feedback', values).then(payload);
export const deleteFeedback = (id) => api.delete(`/feedback/${id}`).then(payload);
