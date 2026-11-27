import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

// Auto-load .env if present
try {
  const envPath = path.resolve(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
        const [k, ...v] = trimmed.split('=');
        const key = k.trim();
        const val = v.join('=').trim().replace(/^["']|["']$/g, '');
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  }
} catch {}

import {
  initMongoDB,
  isMongoConnected,
  mongoGetOrder,
  mongoGetOrderByItemId,
  mongoFindOrderByUtr,
  mongoSaveOrder,
  mongoGetOrdersByStatus,
  mongoGetPaidItem,
  mongoSavePaidItem,
  mongoDeletePaidItem,
  mongoGetShare,
  mongoSaveShare,
  mongoRevokeShare,
  mongoIncrementShareView,
  mongoGetShareStatsByItem,
  mongoGetUserByEmailOrUsername,
  mongoGetUserById,
  mongoSaveUser,
  mongoAddAuditLog,
  mongoGetAuditLogs
} from './mongoDb.js';

import { getVerifiedReceiverFromImage } from './qrScanner.js';
import { handleStoryToTimeline, handleGenerateBackground } from './aiStoryServer.js';

// Initialize MongoDB in background
initMongoDB().catch(() => {});

// Secure Storage Path for persistent signing secret
const DATA_DIR = path.resolve(process.cwd(), 'server_data');
const SECRET_FILE = path.join(DATA_DIR, 'signing_secret.key');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Generate or load persistent HMAC signing secret
function getOrCreateSigningSecret() {
  if (process.env.SERVER_SIGNING_SECRET) {
    return process.env.SERVER_SIGNING_SECRET.trim();
  }
  if (fs.existsSync(SECRET_FILE)) {
    try {
      const saved = fs.readFileSync(SECRET_FILE, 'utf8').trim();
      if (saved.length >= 32) return saved;
    } catch {}
  }
  const newSecret = crypto.randomBytes(32).toString('hex');
  try {
    fs.writeFileSync(SECRET_FILE, newSecret, 'utf8');
  } catch {}
  return newSecret;
}

const SIGNING_SECRET = getOrCreateSigningSecret();

// Standard official pricing schedule
export const PRICING_RULES = {
  card: 10,     // ₹10 for 3D Greeting Cards
  letter: 15,   // ₹15 for Multi-Page Heartfelt Letters
  animated: 50  // ₹50 for Animated Storybook Letters
};

/**
 * Constant-time comparison for admin authentication key
 * Prevents timing attacks against the admin secret
 */
function verifyAdminSecret(providedKey) {
  if (!providedKey || typeof providedKey !== 'string') return false;

  const cleanKey = providedKey.startsWith('Bearer ')
    ? providedKey.slice(7).trim()
    : providedKey.trim();

  const configuredKey = (process.env.ADMIN_SECRET_KEY || '').trim();

  // If no admin key configured, refuse all attempts
  if (!configuredKey) {
    console.error('🚨 [Security Alert] ADMIN_SECRET_KEY is not configured in server environment!');
    return false;
  }

  const keyBuffer = Buffer.from(cleanKey, 'utf8');
  const expectedBuffer = Buffer.from(configuredKey, 'utf8');

  if (keyBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(keyBuffer, expectedBuffer);
}

// Cryptographic token helpers
export function signItemToken(itemId, metadata = {}) {
  const payload = JSON.stringify({
    itemId,
    amount: metadata.amount,
    itemType: metadata.itemType,
    tokenHash: metadata.tokenHash || null,
    issuedAt: Date.now()
  });
  const b64Payload = Buffer.from(payload).toString('base64url');
  const signature = crypto.createHmac('sha256', SIGNING_SECRET).update(b64Payload).digest('base64url');
  return `${b64Payload}.${signature}`;
}

export function verifyItemToken(token, expectedItemId = null) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [b64Payload, signature] = parts;

  const expectedSig = crypto.createHmac('sha256', SIGNING_SECRET).update(b64Payload).digest('base64url');
  if (signature !== expectedSig) return null;

  try {
    const payload = JSON.parse(Buffer.from(b64Payload, 'base64url').toString('utf8'));
    if (expectedItemId && payload.itemId !== expectedItemId) {
      return null; // Prevents token reuse across different items!
    }
    return payload;
  } catch {
    return null;
  }
}

/**
 * Main API Request Dispatcher
 */
export async function handleApiRequest(req, res) {
  // Robust pathname resolution across local Node, Express, and Vercel serverless catch-all functions
  let rawUrl = req.url || '/api';
  if (req.query && req.query.path) {
    const subPath = Array.isArray(req.query.path) ? req.query.path.join('/') : req.query.path;
    const queryIdx = (req.url || '').indexOf('?');
    const queryString = queryIdx !== -1 ? req.url.slice(queryIdx) : '';
    rawUrl = `/api/${subPath}${queryString}`;
  } else if (req.headers && req.headers['x-matched-path'] && req.headers['x-matched-path'].startsWith('/api')) {
    rawUrl = req.headers['x-matched-path'];
  } else if (req.headers && req.headers['x-forwarded-url'] && req.headers['x-forwarded-url'].startsWith('/api')) {
    rawUrl = req.headers['x-forwarded-url'];
  } else if (req.headers && req.headers['x-original-url'] && req.headers['x-original-url'].startsWith('/api')) {
    rawUrl = req.headers['x-original-url'];
  }

  const urlObj = new URL(rawUrl, `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;
  const method = req.method;

  // JSON responder helper
  const jsonResponse = (statusCode, data) => {
    res.statusCode = statusCode;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(data));
  };

  const readBody = () => new Promise((resolve, reject) => {
    if (req.body && typeof req.body === 'object') {
      return resolve(req.body);
    }
    if (typeof req.body === 'string') {
      try {
        return resolve(JSON.parse(req.body || '{}'));
      } catch (e) {
        return reject(new Error('Invalid JSON format'));
      }
    }
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch (e) {
        reject(new Error('Invalid JSON format'));
      }
    });
    req.on('error', reject);
  });

  try {
    // ------------------------------------------------------------------------
    // API Root & Health Check Endpoint for Vercel / Render / Uptime monitoring
    // ------------------------------------------------------------------------
    if ((pathname === '/api' || pathname === '/api/') && method === 'GET') {
      return jsonResponse(200, {
        status: 'ok',
        service: 'Khat For You API',
        timestamp: new Date().toISOString()
      });
    }

    if (pathname === '/api/health' && method === 'GET') {
      return jsonResponse(200, {
        status: 'ok',
        service: 'Khat For You',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
      });
    }

    // ------------------------------------------------------------------------
    // 1. GET /api/payment/config
    // Returns payee details, pricing, and QR images without exposing any secrets
    // ------------------------------------------------------------------------
    if (pathname === '/api/payment/config' && method === 'GET') {
      const qrData = getVerifiedReceiverFromImage();

      const upiId = process.env.VITE_UPI_ID
        ? process.env.VITE_UPI_ID.trim()
        : (qrData?.upiId || 'nirjari24@okaxis');

      const payeeName = process.env.VITE_PAYEE_NAME
        ? process.env.VITE_PAYEE_NAME.trim()
        : (qrData?.payeeName || 'Nirjari Purohit');

      return jsonResponse(200, {
        success: true,
        upiId,
        payeeName,
        verifiedFromQr: Boolean(qrData?.success),
        rawUpiPayload: qrData?.rawPayload || null,
        pricing: PRICING_RULES,
        qrImages: {
          card: '/khat-qr-card-10.png',
          letter: '/khat-qr-letter-15.png',
          animated: '/khat-qr-animated-50.png'
        },
        qrImage: '/nirjari-qr-clean.png', // Clean cropped square QR code
        originalQrImage: '/nirjari-gpay-qr.jpg', // Original full screenshot preserved
        cleanQrImage: '/nirjari-qr-clean.png',
        razorpayEnabled: false,
        razorpayKeyId: null
      });
    }

    // ------------------------------------------------------------------------
    // 2. POST /api/payment/create-order
    // Creates a separate unique order for each intended share
    // ------------------------------------------------------------------------
    if (pathname === '/api/payment/create-order' && method === 'POST') {
      const body = await readBody();
      const { itemId, itemType = 'card', title = '' } = body;

      if (!itemId) {
        return jsonResponse(400, { success: false, error: 'itemId is required to create a payment order' });
      }

      const expectedAmount = PRICING_RULES[itemType] || PRICING_RULES.card;
      const orderId = 'khat_ord_' + Date.now() + '_' + crypto.randomBytes(4).toString('hex');

      const newOrder = {
        orderId,
        itemId,
        itemType,
        amount: expectedAmount,
        currency: 'INR',
        title: title || `Khat ${itemType === 'animated' ? 'Story' : itemType === 'letter' ? 'Letter' : 'Card'}`,
        status: 'unpaid',
        utr: null,
        createdAt: new Date().toISOString()
      };

      try {
        await mongoSaveOrder(newOrder);
      } catch (dbErr) {
        return jsonResponse(500, { success: false, error: 'Database write error: ' + dbErr.message });
      }

      return jsonResponse(200, {
        success: true,
        orderId,
        itemId,
        itemType,
        amount: expectedAmount,
        currency: 'INR'
      });
    }

    // ------------------------------------------------------------------------
    // 3. POST /api/payment/submit-utr
    // Records UPI name or reference for owner bank statement verification
    // STRICT RULE: Submitting verification NEVER transitions order to 'paid'!
    // ------------------------------------------------------------------------
    if (pathname === '/api/payment/submit-utr' && method === 'POST') {
      const body = await readBody();
      const { itemId, orderId, itemType = 'card', amount, utr = '', payerName = '' } = body;

      const rawInput = (payerName || utr || '').trim();
      const isDigitsOnly = /^\d+$/.test(rawInput);
      const cleanUtr = rawInput.replace(/[^a-zA-Z0-9 _-]/g, '').toUpperCase();

      if (!itemId || (isDigitsOnly && cleanUtr.length < 6) || cleanUtr.length < 3 || cleanUtr.length > 50) {
        return jsonResponse(400, {
          success: false,
          error: 'Valid itemId and minimum 3 characters UPI name or reference are required'
        });
      }

      // 1. Verify expected payment amount
      const expectedAmount = PRICING_RULES[itemType] || PRICING_RULES.card;
      if (amount && Number(amount) !== expectedAmount) {
        return jsonResponse(400, {
          success: false,
          error: `Invalid payment amount ₹${amount}. Expected price for ${itemType} is ₹${expectedAmount}.`
        });
      }

      // 2. Prevent duplicate UTR abuse across orders
      const existingWithUtr = await mongoFindOrderByUtr(cleanUtr);
      if (existingWithUtr && existingWithUtr.itemId !== itemId) {
        return jsonResponse(409, {
          success: false,
          error: 'Duplicate transaction reference. This UTR reference has already been submitted for another item.'
        });
      }

      // 3. Retrieve or create matching order
      let order = orderId ? await mongoGetOrder(orderId) : await mongoGetOrderByItemId(itemId);
      if (!order) {
        order = {
          orderId: orderId || ('khat_ord_' + Date.now() + '_' + crypto.randomBytes(4).toString('hex')),
          itemId,
          itemType,
          amount: expectedAmount,
          currency: 'INR',
          createdAt: new Date().toISOString()
        };
      }

      // Do not allow re-submitting on an already approved/paid order
      if (order.status === 'paid' || order.status === 'approved') {
        return jsonResponse(400, {
          success: false,
          error: 'This item has already been verified and paid.'
        });
      }

      // Explicitly set status to 'pending' — NEVER 'paid'!
      order.utr = cleanUtr;
      order.payerName = rawInput;
      order.amount = expectedAmount;
      order.itemType = itemType;
      order.status = 'pending';
      order.submittedAt = new Date().toISOString();

      try {
        await mongoSaveOrder(order);
      } catch (dbErr) {
        return jsonResponse(500, { success: false, error: 'Database write error: ' + dbErr.message });
      }

      return jsonResponse(200, {
        success: true,
        status: 'pending',
        orderId: order.orderId,
        utr: cleanUtr,
        message: 'Payment reference submitted for owner verification. Creation remains locked until verified.'
      });
    }

    // ------------------------------------------------------------------------
    // 4. GET /api/payment/status/:itemId
    // Returns current verification status (unpaid | pending | approved | rejected)
    // ------------------------------------------------------------------------
    if (pathname.startsWith('/api/payment/status/') && method === 'GET') {
      const itemId = pathname.replace('/api/payment/status/', '').trim();
      if (!itemId) {
        return jsonResponse(400, { success: false, error: 'itemId is required' });
      }

      // 1. Check confirmed paid entitlement
      const paidItem = await mongoGetPaidItem(itemId);
      if (paidItem) {
        return jsonResponse(200, {
          success: true,
          status: 'approved',
          token: paidItem.token,
          paidAt: paidItem.verifiedAt
        });
      }

      // 2. Check pending or rejected order
      const order = await mongoGetOrderByItemId(itemId);
      if (order) {
        if (order.status === 'pending') {
          return jsonResponse(200, {
            success: true,
            status: 'pending',
            orderId: order.orderId,
            utr: order.utr,
            amount: order.amount
          });
        }
        if (order.status === 'rejected') {
          return jsonResponse(200, {
            success: true,
            status: 'rejected',
            reason: order.notes || 'Payment reference could not be verified'
          });
        }
      }

      return jsonResponse(200, {
        success: true,
        status: 'unpaid'
      });
    }

    // ------------------------------------------------------------------------
    // 5. POST /api/payment/cancel-pending
    // Allows user to cancel pending submission (e.g. to fix a mistyped UTR)
    // ------------------------------------------------------------------------
    if (pathname === '/api/payment/cancel-pending' && method === 'POST') {
      const body = await readBody();
      const { itemId } = body;

      if (!itemId) {
        return jsonResponse(400, { success: false, error: 'itemId is required' });
      }

      const order = await mongoGetOrderByItemId(itemId);
      if (order && order.status === 'pending') {
        order.status = 'unpaid';
        order.utr = null;
        await mongoSaveOrder(order);
      }

      return jsonResponse(200, {
        success: true,
        status: 'unpaid',
        message: 'Pending reference cancelled. You may now enter the correct UTR.'
      });
    }

    // ------------------------------------------------------------------------
    // 6. POST /api/admin/verify-utr
    // Secure administrator verification & approval endpoint
    // Requires x-admin-key header matching ADMIN_SECRET_KEY
    // ------------------------------------------------------------------------
    if (pathname === '/api/admin/verify-utr' && method === 'POST') {
      const providedKey = req.headers['x-admin-key'] || req.headers['authorization'];

      if (!verifyAdminSecret(providedKey)) {
        return jsonResponse(401, {
          success: false,
          error: 'Unauthorized. Invalid administrator verification secret.'
        });
      }

      const body = await readBody();
      const { itemId, orderId, action = 'approve', notes = '' } = body;

      if (!itemId && !orderId) {
        return jsonResponse(400, { success: false, error: 'itemId or orderId is required' });
      }

      const order = orderId
        ? await mongoGetOrder(orderId)
        : await mongoGetOrderByItemId(itemId);

      const targetItemId = itemId || order?.itemId;
      if (!targetItemId) {
        return jsonResponse(404, { success: false, error: 'Order or item not found' });
      }

      if (action === 'approve') {
        // Prevent repeated approval
        if (order && (order.status === 'paid' || order.status === 'approved')) {
          const existingPaid = await mongoGetPaidItem(targetItemId);
          if (existingPaid) {
            return jsonResponse(400, {
              success: false,
              error: 'Order is already approved and paid. Repeat approval rejected.'
            });
          }
        }

        const itemType = order?.itemType || 'card';
        const expectedAmount = PRICING_RULES[itemType] || 10;
        const utr = order?.utr || 'VERIFIED_BY_ADMIN';

        // Cryptographically random high-entropy share token
        const rawToken = 'khat_tok_' + crypto.randomBytes(24).toString('base64url');
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
        const signedToken = signItemToken(targetItemId, {
          amount: expectedAmount,
          itemType,
          tokenHash
        });

        // Save paid entitlement to MongoDB
        const paidEntitlement = {
          itemId: targetItemId,
          orderId: order?.orderId || null,
          itemType,
          amount: expectedAmount,
          utr,
          tokenHash,
          token: signedToken,
          status: 'paid',
          verifiedAt: new Date().toISOString(),
          verifiedBy: 'admin',
          notes: notes || 'Verified against bank statement by administrator'
        };

        try {
          await mongoSavePaidItem(paidEntitlement);

          if (order) {
            order.status = 'paid';
            order.approvedAt = new Date().toISOString();
            order.approvedBy = 'admin';
            order.notes = notes;
            await mongoSaveOrder(order);
          }

          await mongoAddAuditLog({
            action: 'approve',
            actor: 'admin',
            itemId: targetItemId,
            orderId: order?.orderId,
            amount: expectedAmount,
            utr
          });
        } catch (dbErr) {
          return jsonResponse(500, { success: false, error: 'Database write error: ' + dbErr.message });
        }

        return jsonResponse(200, {
          success: true,
          status: 'approved',
          itemId: targetItemId,
          token: signedToken
        });
      } else {
        // Reject action
        try {
          if (order) {
            order.status = 'rejected';
            order.rejectedAt = new Date().toISOString();
            order.notes = notes || 'Transaction reference not found in bank statement';
            await mongoSaveOrder(order);
          }

          await mongoDeletePaidItem(targetItemId);

          await mongoAddAuditLog({
            action: 'reject',
            actor: 'admin',
            itemId: targetItemId,
            orderId: order?.orderId,
            notes
          });
        } catch (dbErr) {
          return jsonResponse(500, { success: false, error: 'Database write error: ' + dbErr.message });
        }

        return jsonResponse(200, {
          success: true,
          status: 'rejected',
          itemId: targetItemId,
          message: 'Order marked as rejected.'
        });
      }
    }

    // ------------------------------------------------------------------------
    // 7. GET /api/admin/pending-orders
    // Secure list of pending orders for admin review portal
    // ------------------------------------------------------------------------
    if (pathname === '/api/admin/pending-orders' && method === 'GET') {
      const providedKey = req.headers['x-admin-key'] || req.headers['authorization'];

      if (!verifyAdminSecret(providedKey)) {
        return jsonResponse(401, {
          success: false,
          error: 'Unauthorized. Invalid administrator verification secret.'
        });
      }

      const pendingOrders = await mongoGetOrdersByStatus('pending');
      return jsonResponse(200, {
        success: true,
        orders: pendingOrders
      });
    }

    // ------------------------------------------------------------------------
    // 8. POST /api/admin/revoke-share
    // Revoke a previously generated share link immediately
    // ------------------------------------------------------------------------
    if (pathname === '/api/admin/revoke-share' && method === 'POST') {
      const providedKey = req.headers['x-admin-key'] || req.headers['authorization'];

      if (!verifyAdminSecret(providedKey)) {
        return jsonResponse(401, {
          success: false,
          error: 'Unauthorized. Invalid administrator verification secret.'
        });
      }

      const body = await readBody();
      const { shareId, itemId } = body;

      if (!shareId && !itemId) {
        return jsonResponse(400, { success: false, error: 'shareId or itemId is required' });
      }

      if (shareId) {
        await mongoRevokeShare(shareId);
      }
      if (itemId) {
        await mongoDeletePaidItem(itemId);
      }

      await mongoAddAuditLog({
        action: 'revoke',
        actor: 'admin',
        shareId,
        itemId
      });

      return jsonResponse(200, {
        success: true,
        message: 'Share link has been revoked.'
      });
    }

    // ------------------------------------------------------------------------
    // 9. POST /api/share/create-link
    // Enforce paid entitlement before generating public share link
    // ------------------------------------------------------------------------
    if (pathname === '/api/share/create-link' && method === 'POST') {
      const body = await readBody();
      const { itemId, cardData, verificationToken } = body;

      if (!itemId || !cardData) {
        return jsonResponse(400, { success: false, error: 'itemId and cardData are required' });
      }

      // Check 1: Is item marked paid in database?
      const paidRecord = await mongoGetPaidItem(itemId);
      const isPaidOnServer = Boolean(paidRecord && paidRecord.status === 'paid');

      // Check 2: Cryptographically verify signed token for THIS exact item
      const verifiedPayload = verifyItemToken(verificationToken, itemId);

      if (!isPaidOnServer && !verifiedPayload) {
        // Strict HTTP 402 Payment Required
        return jsonResponse(402, {
          success: false,
          error: 'Payment Required. Unpaid creations cannot generate public share links.'
        });
      }

      // Generate non-guessable, cryptographically random share ID
      const shareId = 'khat_' + crypto.randomBytes(16).toString('base64url');

      const sanitized = {
        ...cardData,
        id: itemId,
        isApproved: true,
        paidAt: paidRecord?.verifiedAt || new Date().toISOString()
      };

      const shareRecord = {
        shareId,
        itemId,
        itemType: cardData.cardType || 'card',
        cardData: sanitized,
        tokenHash: paidRecord?.tokenHash || null,
        isPaid: true,
        isRevoked: false,
        createdAt: new Date().toISOString()
      };

      try {
        await mongoSaveShare(shareRecord);
      } catch (dbErr) {
        return jsonResponse(500, { success: false, error: 'Database write error: ' + dbErr.message });
      }

      const origin = `${req.headers['x-forwarded-proto'] || 'http'}://${req.headers.host || 'localhost:3000'}`;
      const shareUrl = `${origin}/#share=${shareId}`;

      return jsonResponse(200, {
        success: true,
        shareId,
        shareUrl
      });
    }

    // ------------------------------------------------------------------------
    // 10. GET /api/share/get/:shareId
    // Serve verified shared creation to recipient & track viewer count
    // ------------------------------------------------------------------------
    if (pathname.startsWith('/api/share/get/') && method === 'GET') {
      const shareId = pathname.replace('/api/share/get/', '').trim();
      const share = await mongoGetShare(shareId);

      if (!share || !share.isPaid || share.isRevoked) {
        return jsonResponse(404, {
          success: false,
          error: 'Share link not found, revoked, or unpaid.'
        });
      }

      // Track viewer interaction
      const updatedShare = await mongoIncrementShareView(shareId, {
        userAgent: req.headers['user-agent'] || 'unknown'
      });
      const views = updatedShare ? updatedShare.views : ((share.views || 0) + 1);

      return jsonResponse(200, {
        success: true,
        cardData: share.cardData,
        shareId: share.shareId,
        itemId: share.itemId,
        isPaid: true,
        views
      });
    }

    // ------------------------------------------------------------------------
    // 10b. GET /api/share/stats/:itemId
    // Retrieve viewer metrics for creator dashboard
    // ------------------------------------------------------------------------
    if (pathname.startsWith('/api/share/stats/') && method === 'GET') {
      const itemId = pathname.replace('/api/share/stats/', '').trim();
      const share = await mongoGetShareStatsByItem(itemId);
      return jsonResponse(200, {
        success: true,
        itemId,
        views: share?.views || 0,
        lastViewedAt: share?.lastViewedAt || null,
        shareId: share?.shareId || null,
        isViewed: Boolean(share && (share.views || 0) > 0)
      });
    }

    // ------------------------------------------------------------------------
    // 10c. User Authentication Endpoints (Register & Login)
    // ------------------------------------------------------------------------
    if (pathname === '/api/auth/register' && method === 'POST') {
      const body = await readBody();
      const { fullName, emailOrUsername, email, username, password, id } = body;
      const cleanEmail = (email || emailOrUsername || '').trim().toLowerCase();
      if (!cleanEmail) {
        return jsonResponse(400, { success: false, error: 'Email or username is required' });
      }
      const existing = await mongoGetUserByEmailOrUsername(cleanEmail);
      if (existing) {
        return jsonResponse(409, { success: false, error: 'An account with this email or username already exists. Please log in.' });
      }
      const user = await mongoSaveUser({
        id: id || `KHAT-${Math.floor(1000 + Math.random() * 9000)}`,
        name: fullName || (cleanEmail.includes('@') ? cleanEmail.split('@')[0] : cleanEmail),
        email: cleanEmail.includes('@') ? cleanEmail : `${cleanEmail}@khatforyou.com`,
        username: username || cleanEmail.replace(/[^a-z0-9_]/g, '_'),
        password: password || 'password123',
        createdAt: new Date().toISOString()
      });
      return jsonResponse(200, {
        success: true,
        user: { id: user.id, name: user.name, email: user.email, username: user.username }
      });
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = await readBody();
      const { emailOrUsername, password } = body;
      const clean = (emailOrUsername || '').trim().toLowerCase();
      const user = await mongoGetUserByEmailOrUsername(clean);
      if (!user) {
        return jsonResponse(404, { success: false, error: 'No account found with this email or username. Please register first.' });
      }
      if (user.password && user.password !== password) {
        return jsonResponse(401, { success: false, error: 'Incorrect password. Please try again.' });
      }
      return jsonResponse(200, {
        success: true,
        user: { id: user.id, name: user.name, email: user.email, username: user.username }
      });
    }

    // ------------------------------------------------------------------------
    // 11. GET /api/share/verify-item/:itemId
    // Verify direct item entitlement
    // ------------------------------------------------------------------------
    if (pathname.startsWith('/api/share/verify-item/') && method === 'GET') {
      const itemId = pathname.replace('/api/share/verify-item/', '').trim();
      const paidRecord = await mongoGetPaidItem(itemId);

      if (!paidRecord || paidRecord.status !== 'paid') {
        return jsonResponse(402, {
          success: false,
          paid: false,
          error: 'Creation is unpaid. Recipient access locked.'
        });
      }

      return jsonResponse(200, {
        success: true,
        paid: true,
        itemId,
        paidAt: paidRecord.verifiedAt
      });
    }

    // ------------------------------------------------------------------------
    // 12. POST /api/payment/webhook
    // Extensible endpoint for future verified merchant payment webhooks
    // (e.g. Cashfree / Razorpay / UPI Merchant Webhook)
    // ------------------------------------------------------------------------
    if (pathname === '/api/payment/webhook' && method === 'POST') {
      const signature = req.headers['x-webhook-signature'];
      if (!signature) {
        return jsonResponse(400, { success: false, error: 'Missing webhook signature header' });
      }

      // Webhook payload handling structure (ready for merchant gateway secret verification)
      const body = await readBody();
      console.log('Received merchant payment webhook:', body?.event || 'unknown_event');

      return jsonResponse(200, { success: true, message: 'Webhook received' });
    }

    // ------------------------------------------------------------------------
    // 13. POST /api/story-to-timeline
    // ------------------------------------------------------------------------
    if (pathname === '/api/story-to-timeline') {
      return await handleStoryToTimeline(req, res, readBody);
    }

    // ------------------------------------------------------------------------
    // 14. POST /api/generate-background
    // ------------------------------------------------------------------------
    if (pathname === '/api/generate-background') {
      return await handleGenerateBackground(req, res, readBody);
    }

    // Fallback for unhandled API routes
    return jsonResponse(404, { success: false, error: 'API endpoint not found' });
  } catch (err) {
    console.error('API Error:', err);
    return jsonResponse(500, { success: false, error: err.message || 'Internal server error' });
  }
}
