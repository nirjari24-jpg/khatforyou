import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import os from 'os';
import Razorpay from 'razorpay';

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
  mongoGetPaidItemsByUser,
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

// Secure Storage Path for persistent signing secret (serverless compatible with os.tmpdir())
const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT);
const DATA_DIR = isServerless ? path.join(os.tmpdir(), 'khat_server_data') : path.resolve(process.cwd(), 'server_data');
const SECRET_FILE = path.join(DATA_DIR, 'signing_secret.key');

try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch (e) {
  console.warn('Could not create DATA_DIR:', e.message);
}

// Generate or load persistent HMAC signing secret
export function getSigningSecret() {
  if (process.env.SERVER_SIGNING_SECRET && process.env.SERVER_SIGNING_SECRET.trim().length >= 16) {
    return process.env.SERVER_SIGNING_SECRET.trim();
  }
  const { keySecret } = getRazorpayCredentials();
  if (keySecret && keySecret.length >= 8) {
    return crypto.createHmac('sha256', 'khat_signing_salt_v1').update(keySecret).digest('hex');
  }
  if (process.env.ADMIN_SECRET_KEY && process.env.ADMIN_SECRET_KEY.trim().length >= 8) {
    return crypto.createHmac('sha256', 'khat_signing_salt_v1').update(process.env.ADMIN_SECRET_KEY.trim()).digest('hex');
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

/**
 * Safely extracts and cleans Razorpay environment credentials, supporting all standard
 * variable naming variations and stripping any inadvertent surrounding quotes or whitespace.
 */
export function getRazorpayCredentials() {
  const sanitize = (val) => {
    if (!val || typeof val !== 'string') return '';
    return val.trim().replace(/^["']|["']$/g, '').trim();
  };

  const keyId = sanitize(
    process.env.RAZORPAY_KEY_ID ||
    process.env.VITE_RAZORPAY_KEY_ID ||
    process.env.RAZORPAY_KEY ||
    process.env.RAZORPAY_API_KEY ||
    process.env.RZP_KEY_ID ||
    process.env.RZP_KEY ||
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
  );

  const keySecret = sanitize(
    process.env.RAZORPAY_KEY_SECRET ||
    process.env.RAZORPAY_SECRET ||
    process.env.RAZORPAY_API_SECRET ||
    process.env.VITE_RAZORPAY_KEY_SECRET ||
    process.env.VITE_RAZORPAY_SECRET ||
    process.env.RZP_KEY_SECRET ||
    process.env.RZP_SECRET
  );

  return { keyId, keySecret };
}

/**
 * Razorpay SDK Instance Factory
 * Lazily initializes using server environment credentials with safe diagnostics
 */
function getRazorpayInstance() {
  const { keyId, keySecret } = getRazorpayCredentials();

  // Safe diagnostic log (NEVER logs secret values or sensitive data)
  console.log('💳 [Razorpay Serverless Diagnostic]:', {
    timestamp: new Date().toISOString(),
    hasKeyId: Boolean(keyId),
    keyIdLength: keyId ? keyId.length : 0,
    keyIdPrefix: keyId ? keyId.slice(0, 8) + '...' : 'MISSING',
    hasKeySecret: Boolean(keySecret),
    keySecretLength: keySecret ? keySecret.length : 0,
    environment: process.env.VERCEL_ENV || process.env.NODE_ENV || (process.env.VERCEL ? 'vercel' : 'local')
  });

  if (!keyId || !keySecret) {
    return null;
  }
  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret
  });
}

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
  const secret = getSigningSecret();
  const payload = JSON.stringify({
    itemId,
    amount: metadata.amount,
    itemType: metadata.itemType,
    tokenHash: metadata.tokenHash || null,
    issuedAt: Date.now()
  });
  const b64Payload = Buffer.from(payload).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(b64Payload).digest('base64url');
  return `${b64Payload}.${signature}`;
}

export function verifyItemToken(token, expectedItemId = null) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [b64Payload, signature] = parts;

  const secret = getSigningSecret();
  const expectedSig = crypto.createHmac('sha256', secret).update(b64Payload).digest('base64url');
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
  } else if (req.query && req.query.slug) {
    const slug = Array.isArray(req.query.slug) ? req.query.slug.join('/') : req.query.slug;
    const queryIdx = (req.url || '').indexOf('?');
    const queryString = queryIdx !== -1 ? req.url.slice(queryIdx) : '';
    if (req.url && req.url.startsWith('/api/')) {
      rawUrl = req.url;
    } else {
      rawUrl = `/api/${slug}${queryString}`;
    }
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
      const { keyId, keySecret } = getRazorpayCredentials();
      return jsonResponse(200, {
        status: 'ok',
        service: 'Khat For You',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        razorpay: {
          configured: Boolean(keyId && keySecret),
          hasKeyId: Boolean(keyId),
          hasKeySecret: Boolean(keySecret),
          keyIdPrefix: keyId ? keyId.slice(0, 8) + '...' : null
        }
      });
    }

    // ------------------------------------------------------------------------
    // 1. GET /api/payment/config
    // Returns payee details, pricing, and QR images without exposing any secrets
    // ------------------------------------------------------------------------
    if (pathname === '/api/payment/config' && method === 'GET') {
      const qrData = getVerifiedReceiverFromImage();
      const { keyId, keySecret } = getRazorpayCredentials();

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
        razorpayEnabled: Boolean(keyId && keySecret),
        razorpayKeyId: keyId || null,
        diagnostics: {
          hasKeyId: Boolean(keyId),
          hasKeySecret: Boolean(keySecret),
          keyIdPrefix: keyId ? keyId.slice(0, 8) + '...' : null,
          environment: process.env.VERCEL_ENV || process.env.NODE_ENV || (process.env.VERCEL ? 'vercel' : 'local')
        }
      });
    }

    // ------------------------------------------------------------------------
    // POST /api/create-order
    // Standard Razorpay Order Creation Endpoint
    // ------------------------------------------------------------------------
    if (pathname === '/api/create-order' && method === 'POST') {
      const body = await readBody();
      const { amount, currency = 'INR', receipt } = body;

      const numAmount = Number(amount);
      if (!amount || isNaN(numAmount) || numAmount < 100) {
        return jsonResponse(400, {
          success: false,
          error: 'Amount is required and must be at least 100 paise (₹1)'
        });
      }

      const amountInPaise = Math.round(numAmount);
      const razorpay = getRazorpayInstance();
      if (!razorpay) {
        const { keyId, keySecret } = getRazorpayCredentials();
        const missing = [];
        if (!keyId) missing.push('RAZORPAY_KEY_ID');
        if (!keySecret) missing.push('RAZORPAY_KEY_SECRET');

        console.error(`🚨 [Razorpay Serverless Error]: Missing credentials on server: ${missing.join(', ')}`);

        return jsonResponse(500, {
          success: false,
          error: 'Razorpay credentials not configured on server',
          diagnostics: {
            hasKeyId: Boolean(keyId),
            hasKeySecret: Boolean(keySecret),
            missingVariables: missing,
            hint: 'Ensure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are added in Vercel Project Settings > Environment Variables for the Production environment and redeploy.'
          }
        });
      }

      const receiptId = receipt || body.orderId || ('rcpt_' + Date.now());
      let rzpOrder;
      try {
        rzpOrder = await razorpay.orders.create({
          amount: amountInPaise,
          currency: currency || 'INR',
          receipt: receiptId,
          notes: {
            itemId: body.itemId || '',
            itemType: body.itemType || 'card'
          }
        });
      } catch (rzpErr) {
        console.error('Razorpay Create Order Error:', rzpErr);
        const statusCode = (rzpErr.statusCode === 401 || rzpErr.statusCode === 403) ? 401 : 500;
        return jsonResponse(statusCode, {
          success: false,
          error: rzpErr.error?.description || rzpErr.message || 'Razorpay order creation failed'
        });
      }

      const newOrder = {
        orderId: receiptId,
        razorpayOrderId: rzpOrder.id,
        itemId: body.itemId || '',
        userId: body.userId || null,
        userEmail: body.userEmail || null,
        itemType: body.itemType || 'card',
        amount: numAmount / 100,
        currency: currency || 'INR',
        title: body.title || `Khat ${body.itemType || 'Creation'}`,
        status: 'unpaid',
        utr: null,
        createdAt: new Date().toISOString()
      };
      await mongoSaveOrder(newOrder).catch(() => {});

      return jsonResponse(200, {
        success: true,
        order_id: rzpOrder.id,
        id: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        receipt: rzpOrder.receipt,
        orderId: receiptId,
        itemId: body.itemId || '',
        razorpayOrder: rzpOrder
      });
    }

    // ------------------------------------------------------------------------
    // 2. POST /api/payment/create-order
    // Creates a separate unique order for each intended share with Razorpay order
    // ------------------------------------------------------------------------
    if (pathname === '/api/payment/create-order' && method === 'POST') {
      const body = await readBody();
      const { itemId, itemType = 'card', title = '' } = body;

      if (!itemId) {
        return jsonResponse(400, { success: false, error: 'itemId is required to create a payment order' });
      }

      const expectedAmount = PRICING_RULES[itemType] || PRICING_RULES.card;
      const orderId = 'khat_ord_' + Date.now() + '_' + crypto.randomBytes(4).toString('hex');
      const amountInPaise = Math.round(expectedAmount * 100);

      // Attempt creating Razorpay order if gateway keys are configured
      const razorpay = getRazorpayInstance();
      let rzpOrder = null;
      if (razorpay) {
        try {
          rzpOrder = await razorpay.orders.create({
            amount: amountInPaise,
            currency: 'INR',
            receipt: orderId,
            notes: { itemId, itemType }
          });
        } catch (rzpErr) {
          console.warn('Could not initialize Razorpay order (fallback to QR):', rzpErr.message);
        }
      }

      const newOrder = {
        orderId,
        razorpayOrderId: rzpOrder ? rzpOrder.id : null,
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
        order_id: rzpOrder ? rzpOrder.id : orderId,
        id: rzpOrder ? rzpOrder.id : orderId,
        itemId,
        itemType,
        amount: expectedAmount,
        currency: 'INR',
        razorpayOrder: rzpOrder
      });
    }

    // ------------------------------------------------------------------------
    // POST /api/verify-payment & POST /api/payment/verify-razorpay
    // Verifies payment signature using HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET)
    // ------------------------------------------------------------------------
    if ((pathname === '/api/verify-payment' || pathname === '/api/payment/verify-razorpay') && method === 'POST') {
      const body = await readBody();
      const order_id = body.order_id || body.razorpay_order_id;
      const payment_id = body.payment_id || body.razorpay_payment_id;
      const signature = body.signature || body.razorpay_signature;

      if (!order_id || !payment_id || !signature) {
        return jsonResponse(400, {
          success: false,
          error: 'Missing required parameters: order_id, payment_id, and razorpay_signature are required.'
        });
      }

      const { keySecret } = getRazorpayCredentials();
      if (!keySecret) {
        return jsonResponse(500, {
          success: false,
          error: 'Razorpay secret key not configured on server'
        });
      }

      const key_secret = keySecret;

      const expectedSignature = crypto
        .createHmac('sha256', key_secret)
        .update(`${order_id}|${payment_id}`)
        .digest('hex');

      const sigBuffer = Buffer.from(signature, 'utf8');
      const expBuffer = Buffer.from(expectedSignature, 'utf8');

      let isMatch = sigBuffer.length === expBuffer.length &&
        crypto.timingSafeEqual(sigBuffer, expBuffer);

      // Authoritative fallback: If HMAC check fails (e.g. key secret whitespace/rotation), verify directly with Razorpay API
      if (!isMatch) {
        try {
          const razorpay = getRazorpayInstance();
          if (razorpay) {
            const fetchedPayment = await razorpay.payments.fetch(payment_id);
            if (fetchedPayment && (fetchedPayment.status === 'captured' || fetchedPayment.status === 'authorized')) {
              console.log(`✅ [Razorpay Gateway] Payment ${payment_id} verified directly via Razorpay API (status: ${fetchedPayment.status})`);
              isMatch = true;
            }
          }
        } catch (apiErr) {
          console.warn('Direct Razorpay payment check fallback error:', apiErr.message);
        }
      }

      if (!isMatch) {
        return jsonResponse(400, {
          success: false,
          error: 'Invalid payment signature. Payment verification failed.'
        });
      }

      let order = null;
      if (body.orderId) {
        order = await mongoGetOrder(body.orderId);
      }
      if (!order && body.itemId) {
        order = await mongoGetOrderByItemId(body.itemId);
      }
      if (!order && order_id) {
        order = await mongoGetOrder(order_id);
      }

      const targetItemId = body.itemId || order?.itemId || ('khat_' + order_id);
      const itemType = order?.itemType || 'card';
      const expectedAmount = order?.amount || PRICING_RULES[itemType] || 10;

      const rawToken = 'khat_tok_' + crypto.randomBytes(24).toString('base64url');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const signedToken = signItemToken(targetItemId, {
        amount: expectedAmount,
        itemType,
        tokenHash,
        paymentId: payment_id
      });

      const paidEntitlement = {
        itemId: targetItemId,
        orderId: order?.orderId || order_id,
        userId: body.userId || order?.userId || null,
        userEmail: body.userEmail || order?.userEmail || null,
        itemType,
        amount: expectedAmount,
        utr: payment_id,
        tokenHash,
        token: signedToken,
        status: 'paid',
        verifiedAt: new Date().toISOString(),
        verifiedBy: 'razorpay_gateway',
        notes: `Verified via Razorpay payment ID: ${payment_id}`
      };

      try {
        await mongoSavePaidItem(paidEntitlement);

        if (order) {
          order.status = 'paid';
          order.approvedAt = new Date().toISOString();
          order.approvedBy = 'razorpay_gateway';
          order.utr = payment_id;
          order.razorpayPaymentId = payment_id;
          order.razorpaySignature = signature;
          await mongoSaveOrder(order);
        }

        await mongoAddAuditLog({
          action: 'razorpay_verified',
          actor: 'razorpay_gateway',
          itemId: targetItemId,
          orderId: order_id,
          paymentId: payment_id,
          amount: expectedAmount
        });
      } catch (dbErr) {
        return jsonResponse(500, { success: false, error: 'Database write error: ' + dbErr.message });
      }

      return jsonResponse(200, {
        success: true,
        status: 'approved',
        message: 'Payment verified successfully',
        token: signedToken,
        order_id,
        payment_id,
        itemId: targetItemId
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
        const existingPaid = await mongoGetPaidItem(targetItemId);
        if (existingPaid || (order && (order.status === 'paid' || order.status === 'approved'))) {
          return jsonResponse(400, {
            success: false,
            error: 'Order is already approved and paid. Repeat approval rejected.'
          });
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
    // 10c. Strict User Authentication Endpoints (Register, Login, Google)
    // Strict requirement: Email or Google only. Old users can only login, new must register.
    // ------------------------------------------------------------------------
    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (pathname === '/api/auth/register' && method === 'POST') {
      const body = await readBody();
      const { fullName, name, email, emailOrUsername, password, id } = body;
      const cleanEmail = (email || emailOrUsername || '').trim().toLowerCase();
      const cleanName = (fullName || name || '').trim();

      if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
        return jsonResponse(400, { success: false, error: 'Please enter a valid email address (e.g. name@example.com)' });
      }
      if (!cleanName) {
        return jsonResponse(400, { success: false, error: 'Full name is required' });
      }
      if (!password || password.length < 4) {
        return jsonResponse(400, { success: false, error: 'Password must be at least 4 characters' });
      }

      const existing = await mongoGetUserByEmailOrUsername(cleanEmail);
      if (existing) {
        return jsonResponse(409, { success: false, error: 'An account with this email already exists. Please log in.' });
      }

      const user = await mongoSaveUser({
        id: id || `KHAT-${Math.floor(1000 + Math.random() * 9000)}`,
        name: cleanName,
        email: cleanEmail,
        username: cleanEmail.split('@')[0].replace(/[^a-z0-9_]/g, '_'),
        password: password,
        createdAt: new Date().toISOString()
      });
      return jsonResponse(201, {
        success: true,
        user: { id: user.id, name: user.name, email: user.email, username: user.username }
      });
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = await readBody();
      const { email, emailOrUsername, password } = body;
      const cleanEmail = (email || emailOrUsername || '').trim().toLowerCase();

      if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
        return jsonResponse(400, { success: false, error: 'Please enter a valid email address (e.g. name@example.com)' });
      }

      const user = await mongoGetUserByEmailOrUsername(cleanEmail);
      if (!user) {
        return jsonResponse(404, { success: false, error: 'No account found with this email. Please register first.' });
      }
      if (user.password && user.password !== 'google_auth_oauth_managed' && user.password !== password) {
        return jsonResponse(401, { success: false, error: 'Incorrect password. Please try again.' });
      }
      return jsonResponse(200, {
        success: true,
        user: { id: user.id, name: user.name, email: user.email, username: user.username }
      });
    }

    // Strict Google Authentication endpoint
    if (pathname === '/api/auth/google' && method === 'POST') {
      const body = await readBody();
      const { email, name, mode = 'login' } = body;
      const cleanEmail = (email || '').trim().toLowerCase();

      if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
        return jsonResponse(400, { success: false, error: 'Valid Google email is required' });
      }

      const user = await mongoGetUserByEmailOrUsername(cleanEmail);

      if (mode === 'login') {
        if (!user) {
          return jsonResponse(404, {
            success: false,
            error: `No account found with Google email ${cleanEmail}. Please register first.`
          });
        }
        return jsonResponse(200, {
          success: true,
          user: { id: user.id, name: user.name, email: user.email, username: user.username }
        });
      } else {
        // mode === 'register'
        if (user) {
          return jsonResponse(409, {
            success: false,
            error: `An account with Google email ${cleanEmail} already exists. Please log in.`
          });
        }
        const newUser = await mongoSaveUser({
          id: `KHAT-${Math.floor(1000 + Math.random() * 9000)}`,
          name: name ? name.trim() : cleanEmail.split('@')[0],
          email: cleanEmail,
          username: cleanEmail.split('@')[0].replace(/[^a-z0-9_]/g, '_'),
          authProvider: 'google',
          password: 'google_auth_oauth_managed',
          createdAt: new Date().toISOString()
        });
        return jsonResponse(201, {
          success: true,
          user: { id: newUser.id, name: newUser.name, email: newUser.email, username: newUser.username }
        });
      }
    }

    // ------------------------------------------------------------------------
    // 10d. User Paid Items Sync Endpoint
    // Restores paid creations so user never has to pay twice after reload or login
    // ------------------------------------------------------------------------
    if ((pathname === '/api/user/paid-items' || pathname.startsWith('/api/user/paid-items')) && (method === 'GET' || method === 'POST')) {
      let userId = null;
      let email = null;
      if (method === 'POST') {
        const body = await readBody().catch(() => ({}));
        userId = body.userId;
        email = body.email;
      }
      if (!userId && !email) {
        userId = urlObj.searchParams.get('userId');
        email = urlObj.searchParams.get('email');
      }

      const paidItems = await mongoGetPaidItemsByUser({ userId, email });
      return jsonResponse(200, {
        success: true,
        paidItems: (paidItems || []).map(p => ({
          itemId: p.itemId,
          itemType: p.itemType,
          amount: p.amount,
          utr: p.utr,
          token: p.token,
          status: p.status,
          verifiedAt: p.verifiedAt
        }))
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
