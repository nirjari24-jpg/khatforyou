import { handleApiRequest } from '../../server/paymentServer.js';

export default async function handler(req, res) {
  const slug = Array.isArray(req.query?.slug) ? req.query.slug.join('/') : (req.query?.slug || '');
  const queryIdx = (req.url || '').indexOf('?');
  const queryString = queryIdx !== -1 ? req.url.slice(queryIdx) : '';
  if (slug) {
    req.url = `/api/payment/${slug}${queryString}`;
  }
  return handleApiRequest(req, res);
}
