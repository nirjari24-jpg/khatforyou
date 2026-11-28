import { handleApiRequest } from '../../server/paymentServer.js';

export default async function handler(req, res) {
  return handleApiRequest(req, res);
}
