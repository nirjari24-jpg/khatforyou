import { handleApiRequest } from '../../../server/paymentServer.js';

export default async function handler(req, res) {
  const itemId = Array.isArray(req.query?.itemId) ? req.query.itemId.join('/') : (req.query?.itemId || '');
  if (itemId) {
    req.url = `/api/share/verify-item/${itemId}`;
  }
  return handleApiRequest(req, res);
}
