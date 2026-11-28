import { handleApiRequest } from '../../server/paymentServer.js';

export default async function handler(req, res) {
  if (req.url === '/' || !req.url.startsWith('/api/')) {
    const queryIdx = (req.url || '').indexOf('?');
    const queryString = queryIdx !== -1 ? req.url.slice(queryIdx) : '';
    req.url = `/api/share/create-link${queryString}`;
  }
  return handleApiRequest(req, res);
}
