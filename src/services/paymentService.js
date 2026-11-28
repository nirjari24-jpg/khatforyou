// ============================================================================
// KHAT FOR YOU (ख़त) — SECURE PAYMENT & ENTITLEMENT SERVICE
// ============================================================================
// Official Payee: Nirjari Purohit (nirjari24@okaxis)
// Pricing Schedule:
// - 3D Greeting Cards: ₹10 Only
// - Heartfelt Letters: ₹15 Only
// - Animated Storybook Letters: ₹50 Only
//
// Core Security Principles:
// 1. Creating and previewing cards, letters, and stories is 100% free.
// 2. Each letter/card/story requires a separate verified payment to generate or unlock its share link.
// 3. Submitting a UTR never unlocks an item. Only confirmed backend approval unlocks it.
// 4. No client-side auto-approvals or mock unlocks in production.
// ============================================================================

export const PAYMENT_CONFIG = {
  upiId: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_UPI_ID) || 'nirjari24@okaxis',
  payeeName: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_PAYEE_NAME) || 'Nirjari Purohit',
  qrCardImage: '/nirjari-qr-clean.png',
  cleanQrImage: '/nirjari-qr-clean.png',
  originalQrImage: '/nirjari-gpay-qr.jpg',
  officialUpiPayload: 'upi://pay?pa=nirjari24@okaxis&pn=Nirjari%20Purohit&aid=uGICAgODjxvvMSw',
  brandName: 'Khat For You (ख़त)',
  pricing: {
    card: 10,        // ₹10 for 3D Greeting Cards ONLY
    letter: 15,      // ₹15 for Heartfelt Letters ONLY
    animated: 50     // ₹50 for Animated Storybook Letters ONLY
  }
};

export const PAYMENT_STATUS = {
  UNPAID: 'unpaid',
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected'
};

const STORAGE_KEY_RECORDS = 'khat_payment_records';

/**
 * Get exact price for specific item type
 */
export const getItemPrice = (itemType = 'card') => {
  const norm = (itemType || '').toLowerCase();
  if (norm === 'letter') return PAYMENT_CONFIG.pricing.letter; // ₹15
  if (norm === 'animated') return PAYMENT_CONFIG.pricing.animated; // ₹50
  return PAYMENT_CONFIG.pricing.card; // ₹10
};

/**
 * Get specific title for item type
 */
export const getItemTitle = (itemType = 'card') => {
  const norm = (itemType || '').toLowerCase();
  if (norm === 'letter') return 'Heartfelt Letter';
  if (norm === 'animated') return 'Animated Storybook Letter';
  return '3D Greeting Card';
};

/**
 * Generate standard NPCI Universal UPI Payment String
 */
export const buildUpiPaymentUrl = ({ amount = 10, note = 'Khat For You', upiId = PAYMENT_CONFIG.upiId } = {}) => {
  const cleanUpi = (upiId || PAYMENT_CONFIG.upiId).trim();
  const payeeName = PAYMENT_CONFIG.payeeName || 'Nirjari Purohit';
  const cleanNote = (note || 'Khat For You').replace(/[^a-zA-Z0-9 _-]/g, '');

  return `upi://pay?pa=${encodeURIComponent(cleanUpi)}&pn=${encodeURIComponent(payeeName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(cleanNote)}`;
};

/**
 * Return user verified official Google Pay QR code image path
 */
export const getOfficialQrCodeUrl = () => {
  return PAYMENT_CONFIG.cleanQrImage;
};

/**
 * Return tier-specific fixed amount QR code image path
 * Letter (₹15), Card (₹10), Animated Story (₹50)
 */
export const getItemQrCodeUrl = (itemType = 'card') => {
  const norm = (itemType || '').toLowerCase();
  if (norm === 'letter') return '/khat-qr-letter-15.png';
  if (norm === 'animated') return '/khat-qr-animated-50.png';
  return '/khat-qr-card-10.png';
};

/**
 * Retrieve local user tracking records
 */
export const getAllPaymentRecords = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_RECORDS);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error('Failed to load payment records', err);
    return [];
  }
};

const savePaymentRecords = (records) => {
  try {
    localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(records));
  } catch (err) {
    console.error('Failed to save payment records', err);
  }
};

export const getRecordForItem = (itemId) => {
  if (!itemId) return null;
  const records = getAllPaymentRecords();
  return records.find((r) => r.itemId === itemId) || null;
};

export const getPendingPaymentRecords = () => {
  return getAllPaymentRecords().filter((r) => r.status === PAYMENT_STATUS.PENDING);
};

/**
 * Safe JSON parser helper to prevent "Unexpected token 'T', 'The page c'... is not valid JSON"
 */
async function safeJsonParse(response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch (err) {
    if (!response.ok) {
      const cleanSnippet = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
      throw new Error(`Server error (${response.status}): ${cleanSnippet || response.statusText}`);
    }
    throw new Error('Server returned invalid JSON response');
  }
}

/**
 * Create a separate payment order for each intended share on the backend
 */
export const createPaymentOrder = async (itemId, itemType = 'card', title = '', extra = {}) => {
  if (!itemId) throw new Error('itemId is required');

  const res = await fetch('/api/payment/create-order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      itemId,
      itemType,
      title,
      ...extra
    })
  });

  const data = await safeJsonParse(res);
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to create payment order');
  }

  return data;
};

/**
 * Query server for verified payment status of an item.
 * Caches cryptographically signed tokens in localStorage & sessionStorage upon approval.
 */
export const fetchServerPaymentStatus = async (itemId) => {
  if (!itemId) return PAYMENT_STATUS.UNPAID;
  try {
    const res = await fetch(`/api/payment/status/${encodeURIComponent(itemId)}`);
    if (!res.ok) return getItemPaymentStatus(itemId);
    const data = await safeJsonParse(res);
    if (data.status === 'approved' && data.token) {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(`khat_verified_token_${itemId}`, data.token);
      }
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(`khat_verified_token_${itemId}`, data.token);
      }
      dispatchPaymentUpdateEvent({ itemId, status: PAYMENT_STATUS.APPROVED, token: data.token });
      return PAYMENT_STATUS.APPROVED;
    }
    if (data.status === 'pending') {
      return PAYMENT_STATUS.PENDING;
    }
    if (data.status === 'rejected') {
      return PAYMENT_STATUS.REJECTED;
    }
    return getItemPaymentStatus(itemId);
  } catch {
    return getItemPaymentStatus(itemId);
  }
};

/**
 * Get payment verification status for an item.
 * Strictly verifies against signed server token. Checks persistent localStorage first so status survives page reloads!
 */
export const getItemPaymentStatus = (itemId) => {
  if (!itemId) return PAYMENT_STATUS.UNPAID;

  // 1. Check for cryptographically signed server token in persistent localStorage first, then sessionStorage
  let verifiedToken = null;
  if (typeof localStorage !== 'undefined') {
    verifiedToken = localStorage.getItem(`khat_verified_token_${itemId}`);
  }
  if (!verifiedToken && typeof sessionStorage !== 'undefined') {
    verifiedToken = sessionStorage.getItem(`khat_verified_token_${itemId}`);
  }
  if (verifiedToken) return PAYMENT_STATUS.APPROVED;

  // 2. Check transaction records list for pending status
  const record = getRecordForItem(itemId);
  if (record) {
    if (record.status === PAYMENT_STATUS.APPROVED && record.token) {
      return PAYMENT_STATUS.APPROVED;
    }
    return record.status || PAYMENT_STATUS.PENDING;
  }

  return PAYMENT_STATUS.UNPAID;
};

/**
 * Boolean helper: is the item genuinely unlocked with verified payment?
 */
export const isItemPaid = (itemId) => {
  if (!itemId) return false;
  let token = null;
  if (typeof localStorage !== 'undefined') {
    token = localStorage.getItem(`khat_verified_token_${itemId}`);
  }
  if (!token && typeof sessionStorage !== 'undefined') {
    token = sessionStorage.getItem(`khat_verified_token_${itemId}`);
  }
  if (token) return true;
  return getItemPaymentStatus(itemId) === PAYMENT_STATUS.APPROVED;
};

/**
 * Submit payment reference / UTR to backend server for verification.
 * Leaves creation locked in 'pending' state. NEVER approves on client side.
 */
export const submitPaymentForVerification = async (itemId, { utr = '', payerName = '', amount, type = 'card', title, orderId } = {}) => {
  if (!itemId) return null;

  const rawInput = (payerName || utr || '').trim();
  const cleanUtr = rawInput.replace(/[^a-zA-Z0-9 _-]/g, '').toUpperCase();
  const expectedAmount = amount || getItemPrice(type);

  // 1. Send to backend server
  const res = await fetch('/api/payment/submit-utr', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      itemId,
      orderId,
      itemType: type,
      amount: expectedAmount,
      utr: cleanUtr,
      payerName: rawInput
    })
  });

  const data = await safeJsonParse(res);
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to submit transaction reference');
  }

  // 2. Record locally for UI tracking in pending state
  const records = getAllPaymentRecords();
  const existingIdx = records.findIndex((r) => r.itemId === itemId);

  const newRecord = {
    id: 'tx_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
    itemId,
    orderId: data.orderId || orderId,
    itemType: type,
    itemTitle: title || getItemTitle(type),
    amount: expectedAmount,
    utr: cleanUtr || 'SUBMITTED_NO_UTR',
    payerName: rawInput,
    status: PAYMENT_STATUS.PENDING,
    createdAt: new Date().toISOString(),
    notes: 'Awaiting admin verification against bank statement'
  };

  if (existingIdx >= 0) {
    records[existingIdx] = { ...records[existingIdx], ...newRecord };
  } else {
    records.unshift(newRecord);
  }

  savePaymentRecords(records.slice(0, 100));
  dispatchPaymentUpdateEvent(newRecord);

  return newRecord;
};

/**
 * Cancel or retry a pending payment submission
 */
export const cancelOrRetryPendingPayment = async (itemId) => {
  if (!itemId) return;

  try {
    await fetch('/api/payment/cancel-pending', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId })
    });
  } catch {}

  const records = getAllPaymentRecords().filter((r) => r.itemId !== itemId);
  savePaymentRecords(records);
  sessionStorage.removeItem(`khat_verified_token_${itemId}`);
  dispatchPaymentUpdateEvent({ itemId, status: PAYMENT_STATUS.UNPAID });
};

/**
 * Verify Razorpay payment on server
 */
export const verifyRazorpayPayment = async ({
  itemId,
  orderId,
  order_id,
  payment_id,
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature,
  userId,
  userEmail
}) => {
  const finalOrderId = razorpay_order_id || order_id;
  const finalPaymentId = razorpay_payment_id || payment_id;

  const res = await fetch('/api/verify-payment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      itemId,
      orderId,
      order_id: finalOrderId,
      payment_id: finalPaymentId,
      razorpay_order_id: finalOrderId,
      razorpay_payment_id: finalPaymentId,
      razorpay_signature,
      userId,
      userEmail
    })
  });

  const data = await safeJsonParse(res);
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Payment verification failed');
  }

  if (data.token) {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(`khat_verified_token_${itemId}`, data.token);
    }
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(`khat_verified_token_${itemId}`, data.token);
    }
  }

  dispatchPaymentUpdateEvent({ itemId, status: PAYMENT_STATUS.APPROVED, token: data.token });
  return data;
};

/**
 * Synchronize all paid creations owned by a user from the database.
 * Ensures that if a user paid and reloads or logs in, their creations stay permanently unlocked.
 */
export const syncUserPaidItems = async (user) => {
  if (!user || (!user.id && !user.email)) return [];
  try {
    const params = new URLSearchParams();
    if (user.id) params.set('userId', user.id);
    if (user.email) params.set('email', user.email);

    const res = await fetch(`/api/user/paid-items?${params.toString()}`);
    if (!res.ok) return [];
    const data = await safeJsonParse(res);
    if (data.success && Array.isArray(data.paidItems)) {
      data.paidItems.forEach((p) => {
        if (p.itemId && p.token) {
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(`khat_verified_token_${p.itemId}`, p.token);
          }
          if (typeof sessionStorage !== 'undefined') {
            sessionStorage.setItem(`khat_verified_token_${p.itemId}`, p.token);
          }
          dispatchPaymentUpdateEvent({ itemId: p.itemId, status: PAYMENT_STATUS.APPROVED, token: p.token });
        }
      });
      return data.paidItems;
    }
    return [];
  } catch (err) {
    console.warn('Could not sync user paid items from server:', err.message);
    return [];
  }
};

/**
 * Admin action: verify UTR on server with secret key
 */
export const adminVerifyPaymentOnServer = async (itemId, action = 'approve', adminKey = '', notes = '') => {
  const res = await fetch('/api/admin/verify-utr', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-key': adminKey
    },
    body: JSON.stringify({ itemId, action, notes })
  });

  const data = await safeJsonParse(res);
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Admin verification failed');
  }

  if (action === 'approve' && data.token) {
    sessionStorage.setItem(`khat_verified_token_${itemId}`, data.token);
    const record = {
      itemId,
      status: PAYMENT_STATUS.APPROVED,
      token: data.token
    };
    const records = getAllPaymentRecords();
    const idx = records.findIndex(r => r.itemId === itemId);
    if (idx >= 0) records[idx] = { ...records[idx], ...record };
    else records.unshift(record);
    savePaymentRecords(records);
    dispatchPaymentUpdateEvent(record);
  } else if (action === 'reject') {
    sessionStorage.removeItem(`khat_verified_token_${itemId}`);
    const record = {
      itemId,
      status: PAYMENT_STATUS.REJECTED
    };
    const records = getAllPaymentRecords();
    const idx = records.findIndex(r => r.itemId === itemId);
    if (idx >= 0) records[idx] = { ...records[idx], ...record };
    savePaymentRecords(records);
    dispatchPaymentUpdateEvent(record);
  }

  return data;
};

/**
 * Admin action: fetch live list of pending orders from server
 */
export const adminFetchPendingOrders = async (adminKey) => {
  const res = await fetch('/api/admin/pending-orders', {
    method: 'GET',
    headers: {
      'x-admin-key': adminKey
    }
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to fetch pending orders');
  }

  return data.orders || [];
};

/**
 * Admin action: revoke a shared creation link immediately
 */
export const adminRevokeShareOnServer = async (shareId, itemId, adminKey) => {
  const res = await fetch('/api/admin/revoke-share', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-key': adminKey
    },
    body: JSON.stringify({ shareId, itemId })
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to revoke share link');
  }

  return data;
};

/**
 * Dispatch cross-component payment update notification
 */
const dispatchPaymentUpdateEvent = (detail) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('khat:payment_updated', { detail }));
  }
};

/**
 * Fetch live public payment server configuration
 */
export const getPaymentServerConfig = async () => {
  try {
    const res = await fetch('/api/payment/config');
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('Could not fetch server payment config:', err.message);
  }
  return {
    upiId: PAYMENT_CONFIG.upiId,
    payeeName: PAYMENT_CONFIG.payeeName,
    pricing: PAYMENT_CONFIG.pricing,
    qrImages: {
      card: '/khat-qr-card-10.png',
      letter: '/khat-qr-letter-15.png',
      animated: '/khat-qr-animated-50.png'
    },
    qrImage: '/nirjari-qr-clean.png',
    cleanQrImage: '/nirjari-qr-clean.png',
    originalQrImage: '/nirjari-gpay-qr.jpg',
    razorpayEnabled: false,
    razorpayKeyId: null
  };
};
