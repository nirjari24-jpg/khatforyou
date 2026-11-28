import { handleApiRequest } from '../../../server/paymentServer.js';

export default async function handler(req, res) {
  const shareId = Array.isArray(req.query?.shareId) ? req.query.shareId.join('/') : (req.query?.shareId || '');
  if (shareId) {
    req.url = `/api/share/get/${shareId}`;
  }
  return handleApiRequest(req, res);
}
