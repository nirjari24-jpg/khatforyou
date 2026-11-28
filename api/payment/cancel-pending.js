import { handleApiRequest } from '../../server/paymentServer.js';

export default async function handler(req, res) {
  if (req.url === '/' || !req.url.startsWith('/api/')) {
    req.url = '/api/payment/cancel-pending';
  }
  return handleApiRequest(req, res);
}

