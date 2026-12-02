import { api } from './api.js';

const MAX_PAGES = 100;

export const fetchAllPages = async (url, params = {}) => {
  const items = [];
  let cursor = null;

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const response = await api.get(url, {
      params: { ...params, paginated: 'true', ...(cursor ? { cursor } : {}) },
    });
    const payload = response.data?.data;

    if (Array.isArray(payload)) {
      items.push(...payload);
      break;
    }

    items.push(...(payload?.items || []));
    cursor = payload?.nextCursor || response.headers?.['x-next-cursor'] || null;
    if (!cursor) break;
  }

  return items;
};
