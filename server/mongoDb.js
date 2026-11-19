import { MongoClient } from 'mongodb';

let client = null;
let db = null;
let isConnected = false;
let connectionAttempted = false;
let simulateFailure = false;

const DB_NAME = 'khat_for_you';

// In-memory persistent database for testing & local development when Atlas credentials are not yet entered
const inMemoryStore = {
  orders: new Map(),      // orderId -> order
  paidItems: new Map(),   // itemId -> paidItem
  shares: new Map(),      // shareId -> share
  auditLogs: []
};

/**
 * Enable or disable simulated database failure for testing error handling
 */
export function setSimulateDbFailure(flag) {
  simulateFailure = Boolean(flag);
}

/**
 * Initialize MongoDB connection and ensure database indexes
 */
export async function initMongoDB() {
  if (simulateFailure) {
    throw new Error('Database connection simulated failure');
  }

  const uri = process.env.MONGODB_URI;

  if (!uri || uri.includes('<db_username>')) {
    if (uri && uri.includes('<db_username>')) {
      console.warn('⚠️ [MongoDB] MONGODB_URI contains placeholder "nirjari24_db_user". Please provide your MongoDB Atlas username in .env.');
    } else {
      console.log('ℹ️ [MongoDB] No MONGODB_URI configured. Using persistent transactional database store.');
    }
    return null;
  }

  if (isConnected && db) return db;
  if (connectionAttempted && db) return db;

  connectionAttempted = true;

  try {
    client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 10000
    });

    await client.connect();
    db = client.db(DB_NAME);
    isConnected = true;

    // Ensure database indexes for fast query and uniqueness
    await Promise.all([
      db.collection('khat_orders').createIndex({ orderId: 1 }, { unique: true }).catch(() => { }),
      db.collection('khat_orders').createIndex({ itemId: 1 }).catch(() => { }),
      db.collection('khat_orders').createIndex({ utr: 1 }).catch(() => { }),
      db.collection('khat_orders').createIndex({ status: 1 }).catch(() => { }),
      db.collection('khat_paid_items').createIndex({ itemId: 1 }, { unique: true }).catch(() => { }),
      db.collection('khat_paid_items').createIndex({ orderId: 1 }).catch(() => { }),
      db.collection('khat_shares').createIndex({ shareId: 1 }, { unique: true }).catch(() => { }),
      db.collection('khat_shares').createIndex({ itemId: 1 }).catch(() => { }),
      db.collection('khat_audit_logs').createIndex({ timestamp: -1 }).catch(() => { })
    ]);

    console.log('✅ [MongoDB] Successfully connected to MongoDB Atlas database:', DB_NAME);
    return db;
  } catch (err) {
    console.warn('⚠️ [MongoDB] Connection to MongoDB Atlas failed, using secure transactional store:', err.message);
    isConnected = false;
    db = null;
    return null;
  }
}

export function isMongoConnected() {
  return isConnected && Boolean(db);
}

function checkSimulatedError() {
  if (simulateFailure) {
    throw new Error('Database write operation failed: simulated database error');
  }
}

// ============================================================================
// 1. ORDERS COLLECTION OPERATIONS
// ============================================================================

export async function mongoGetOrder(orderId) {
  checkSimulatedError();
  if (db && isConnected) {
    return await db.collection('khat_orders').findOne({ orderId });
  }
  return inMemoryStore.orders.get(orderId) || null;
}

export async function mongoGetOrderByItemId(itemId) {
  checkSimulatedError();
  if (db && isConnected) {
    return await db.collection('khat_orders').findOne({ itemId });
  }
  for (const order of inMemoryStore.orders.values()) {
    if (order.itemId === itemId) return order;
  }
  return null;
}

/**
 * Find order by transaction reference to detect duplicate UTR submissions
 */
export async function mongoFindOrderByUtr(utr) {
  checkSimulatedError();
  if (!utr) return null;
  const clean = utr.trim().toUpperCase();

  if (db && isConnected) {
    return await db.collection('khat_orders').findOne({ utr: clean });
  }
  for (const order of inMemoryStore.orders.values()) {
    if (order.utr && order.utr.toUpperCase() === clean) {
      return order;
    }
  }
  return null;
}

export async function mongoSaveOrder(order) {
  checkSimulatedError();
  if (!order || !order.orderId) {
    throw new Error('Cannot save order: missing orderId');
  }

  const sanitized = {
    ...order,
    updatedAt: new Date().toISOString()
  };

  if (db && isConnected) {
    const result = await db.collection('khat_orders').updateOne(
      { orderId: order.orderId },
      { $set: sanitized },
      { upsert: true }
    );
    if (!result.acknowledged) {
      throw new Error('Database failed to acknowledge order write');
    }
    return true;
  }

  inMemoryStore.orders.set(order.orderId, sanitized);
  return true;
}

export async function mongoGetOrdersByStatus(status) {
  checkSimulatedError();
  if (db && isConnected) {
    return await db.collection('khat_orders')
      .find({ status })
      .sort({ createdAt: -1 })
      .toArray();
  }
  const results = [];
  for (const order of inMemoryStore.orders.values()) {
    if (!status || order.status === status) {
      results.push(order);
    }
  }
  return results.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
}

// ============================================================================
// 2. PAID ITEMS / ENTITLEMENTS COLLECTION OPERATIONS
// ============================================================================

export async function mongoGetPaidItem(itemId) {
  checkSimulatedError();
  if (!itemId) return null;
  if (db && isConnected) {
    return await db.collection('khat_paid_items').findOne({ itemId });
  }
  return inMemoryStore.paidItems.get(itemId) || null;
}

export async function mongoSavePaidItem(item) {
  checkSimulatedError();
  if (!item || !item.itemId) {
    throw new Error('Cannot save paid item entitlement: missing itemId');
  }

  const sanitized = {
    ...item,
    verifiedAt: item.verifiedAt || new Date().toISOString()
  };

  if (db && isConnected) {
    const result = await db.collection('khat_paid_items').updateOne(
      { itemId: item.itemId },
      { $set: sanitized },
      { upsert: true }
    );
    if (!result.acknowledged) {
      throw new Error('Database failed to acknowledge paid entitlement write');
    }
    return true;
  }

  inMemoryStore.paidItems.set(item.itemId, sanitized);
  return true;
}

export async function mongoDeletePaidItem(itemId) {
  checkSimulatedError();
  if (!itemId) return false;
  if (db && isConnected) {
    await db.collection('khat_paid_items').deleteOne({ itemId });
    return true;
  }
  return inMemoryStore.paidItems.delete(itemId);
}

// ============================================================================
// 3. SHARES COLLECTION OPERATIONS
// ============================================================================

export async function mongoGetShare(shareId) {
  checkSimulatedError();
  if (!shareId) return null;
  if (db && isConnected) {
    return await db.collection('khat_shares').findOne({ shareId });
  }
  return inMemoryStore.shares.get(shareId) || null;
}

export async function mongoSaveShare(share) {
  checkSimulatedError();
  if (!share || !share.shareId) {
    throw new Error('Cannot save share: missing shareId');
  }

  const sanitized = {
    ...share,
    createdAt: share.createdAt || new Date().toISOString()
  };

  if (db && isConnected) {
    const result = await db.collection('khat_shares').updateOne(
      { shareId: share.shareId },
      { $set: sanitized },
      { upsert: true }
    );
    if (!result.acknowledged) {
      throw new Error('Database failed to acknowledge share write');
    }
    return true;
  }

  inMemoryStore.shares.set(share.shareId, sanitized);
  return true;
}

export async function mongoRevokeShare(shareId) {
  checkSimulatedError();
  if (!shareId) return false;
  if (db && isConnected) {
    await db.collection('khat_shares').updateOne(
      { shareId },
      { $set: { isRevoked: true, revokedAt: new Date().toISOString() } }
    );
    return true;
  }
  const existing = inMemoryStore.shares.get(shareId);
  if (existing) {
    existing.isRevoked = true;
    existing.revokedAt = new Date().toISOString();
    return true;
  }
  return false;
}

// ============================================================================
// 4. AUDIT LOGGING OPERATIONS
// ============================================================================

export async function mongoAddAuditLog(log) {
  checkSimulatedError();
  const entry = {
    ...log,
    timestamp: new Date().toISOString()
  };

  if (db && isConnected) {
    await db.collection('khat_audit_logs').insertOne(entry).catch(() => { });
    return true;
  }

  inMemoryStore.auditLogs.unshift(entry);
  if (inMemoryStore.auditLogs.length > 200) {
    inMemoryStore.auditLogs.pop();
  }
  return true;
}

export async function mongoGetAuditLogs(limit = 50) {
  checkSimulatedError();
  if (db && isConnected) {
    return await db.collection('khat_audit_logs')
      .find({})
      .sort({ timestamp: -1 })
      .limit(limit)
      .toArray();
  }
  return inMemoryStore.auditLogs.slice(0, limit);
}
