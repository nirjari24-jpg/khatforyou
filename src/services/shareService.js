import { normalizeAnimatedLetter, SAMPLE_ANIMATED_LETTERS } from '../types/animatedLetter.js';

// Safe JSON parser helper to prevent "Unexpected token" HTML syntax errors
async function safeJsonParse(response) {
  try {
    return await response.json();
  } catch {
    return { success: false, error: `Server returned HTTP ${response.status}` };
  }
}

// Encode, decode, and store Khat For You cards & letters

const STORAGE_KEY = 'khat_saved_cards';
const DRAFT_KEY = 'khat_current_draft';
const ANIMATED_DRAFT_KEY = 'khat_animated_draft';
const ASSETS_KEY = 'khat_uploaded_assets';

// Server-enforced share link generator
export const createSecureShareLink = async (cardData, verificationToken = null) => {
  if (!cardData || !cardData.id) {
    throw new Error('Invalid card data');
  }

  // Clone and sanitize card to avoid unnecessary bloat
  const sanitized = {
    ...cardData,
    uploadedAssets: (cardData.uploadedAssets || []).slice(0, 4)
  };

  const token = verificationToken ||
    (typeof localStorage !== 'undefined' ? localStorage.getItem(`khat_verified_token_${cardData.id}`) : null) ||
    (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(`khat_verified_token_${cardData.id}`) : null);

  const res = await fetch('/api/share/create-link', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      itemId: cardData.id,
      cardData: sanitized,
      verificationToken: token
    })
  });

  const data = await safeJsonParse(res);
  if (!res.ok || !data.success) {
    const errorMsg = data.error || 'Payment required to generate public share link';
    const err = new Error(errorMsg);
    err.status = res.status;
    throw err;
  }

  return {
    success: true,
    shareId: data.shareId,
    shareUrl: data.shareUrl
  };
};

// Fetch verified shared creation for recipient from server
export const fetchSharedCreation = async (shareId) => {
  if (!shareId) return null;
  try {
    const res = await fetch(`/api/share/get/${encodeURIComponent(shareId)}`);
    if (!res.ok) {
      return { success: false, status: res.status, error: 'Unpaid or revoked share link' };
    }
    const data = await safeJsonParse(res);
    if (data.success && data.cardData) {
      const normalized = data.cardData.cardType === 'animated' || data.cardData.scenes
        ? normalizeAnimatedLetter(data.cardData)
        : normalizeCardData(data.cardData);
      if (data.itemId && typeof data.views === 'number') {
        setStoredViewCount(data.itemId, data.views);
      }
      return { success: true, cardData: normalized, isPaid: true, views: data.views || 1 };
    }
    return { success: false, error: 'Invalid response' };
  } catch (err) {
    console.error('Failed to fetch shared creation:', err);
    return { success: false, error: err.message };
  }
};

// Store and retrieve view metrics locally and from server
export const getStoredViewCount = (itemId) => {
  if (!itemId) return 0;
  try {
    const raw = localStorage.getItem(`khat_views_${itemId}`);
    return raw ? parseInt(raw, 10) || 0 : 0;
  } catch {
    return 0;
  }
};

export const setStoredViewCount = (itemId, count) => {
  if (!itemId) return;
  try {
    localStorage.setItem(`khat_views_${itemId}`, String(count));
  } catch { }
};

export const fetchServerViewStats = async (itemId) => {
  if (!itemId) return { views: 0 };
  try {
    const res = await fetch(`/api/share/stats/${encodeURIComponent(itemId)}`);
    if (!res.ok) return { views: getStoredViewCount(itemId) };
    const data = await safeJsonParse(res);
    if (data.success && typeof data.views === 'number') {
      setStoredViewCount(itemId, data.views);
      return data;
    }
    return { views: getStoredViewCount(itemId) };
  } catch {
    return { views: getStoredViewCount(itemId) };
  }
};

// Verify if an item has verified paid status on the server (for legacy hash links)
export const verifyItemPaymentOnServer = async (itemId) => {
  if (!itemId) return { paid: false };
  try {
    const res = await fetch(`/api/share/verify-item/${encodeURIComponent(itemId)}`);
    const data = await safeJsonParse(res);
    return { paid: Boolean(data.paid) };
  } catch {
    return { paid: false };
  }
};

// Legacy fallback (does NOT grant paid privileges without server confirmation)
export const encodeCardToURL = (cardData) => {
  try {
    if (cardData.cardType === 'animated' || cardData.scenes) {
      return encodeAnimatedLetterToURL(cardData);
    }
    const sanitized = {
      ...cardData,
      isApproved: false, // Never trust client-side flag
      uploadedAssets: (cardData.uploadedAssets || []).slice(0, 4)
    };
    const jsonStr = JSON.stringify(sanitized);
    const utf8Bytes = encodeURIComponent(jsonStr);
    const base64 = btoa(utf8Bytes);
    return `${window.location.origin}${window.location.pathname}#card=${base64}`;
  } catch (err) {
    console.error('Failed to encode card URL', err);
    return window.location.href;
  }
};

export const encodeAnimatedLetterToURL = (letterData) => {
  try {
    const normalized = normalizeAnimatedLetter({
      ...letterData,
      isApproved: false // Never trust client-side flag
    });
    const jsonStr = JSON.stringify(normalized);
    const utf8Bytes = encodeURIComponent(jsonStr);
    const base64 = btoa(utf8Bytes);
    return `${window.location.origin}${window.location.pathname}#animated=${base64}`;
  } catch (err) {
    console.error('Failed to encode animated letter URL', err);
    return window.location.href;
  }
};

export const decodeCardFromURL = () => {
  try {
    const hash = window.location.hash;
    if (hash.includes('animated=')) {
      const rawBase64 = hash.split('animated=')[1];
      if (!rawBase64) return null;
      const base64 = rawBase64.split('&')[0].split('?')[0];
      const utf8Bytes = atob(base64);
      const jsonStr = decodeURIComponent(utf8Bytes);
      const parsed = JSON.parse(jsonStr);
      return normalizeAnimatedLetter(parsed);
    }
    if (!hash.includes('card=')) {
      // Also check if path is /letter/:id
      const pathname = window.location.pathname;
      if (pathname.startsWith('/letter/')) {
        const id = pathname.replace('/letter/', '');
        const collection = getLocalCollection();
        const found = collection.find(c => c.id === id);
        if (found) return found;
      }
      return null;
    }
    const rawBase64 = hash.split('card=')[1];
    if (!rawBase64) return null;
    const base64 = rawBase64.split('&')[0].split('?')[0];
    const utf8Bytes = atob(base64);
    const jsonStr = decodeURIComponent(utf8Bytes);
    const parsed = JSON.parse(jsonStr);
    return normalizeCardData(parsed);
  } catch (err) {
    console.error('Failed to parse card from URL hash', err);
    return null;
  }
};

// Ensure all cards adhere to the unified multi-element schema
export const normalizeCardData = (card) => {
  if (!card) return null;
  if (card.cardType === 'animated' || card.scenes) {
    return normalizeAnimatedLetter(card);
  }
  
  const normalized = {
    id: card.id || 'card_' + Date.now(),
    cardType: card.cardType || 'greeting', // 'greeting' | 'letter'
    occasion: card.occasion || 'birthday',
    coverBadge: card.coverBadge || 'Sweet Greeting',
    coverTitle: card.coverTitle || 'Happy Birthday!',
    recipientName: card.recipientName || 'Sarah',
    senderName: card.senderName || 'With Love',
    message: card.message || 'Wishing you the sweetest day!',
    theme: card.theme || {},
    font: card.font || {},
    photoUrl: card.photoUrl || null,
    templateImage: card.templateImage || card.theme?.templateImage || null,
    musicTrack: card.musicTrack || 'birthday',
    activeFX: card.activeFX || 'confetti',
    pages: card.pages || ['front', 'inside'],
    activePage: card.activePage || 'front',
    uploadedAssets: card.uploadedAssets || [],
    elements: (card.elements || []).filter(el => el.type !== 'sticker' || el.userAdded === true)
  };

  // If card has legacy photoUrl but no image element, convert to image element on front
  if (normalized.photoUrl && !normalized.elements.some(e => e.type === 'image')) {
    normalized.elements.unshift({
      id: 'el_photo_' + Date.now(),
      type: 'image',
      side: 'front',
      url: normalized.photoUrl,
      x: 50,
      y: 42,
      width: 220,
      height: 220,
      rotation: 1,
      zIndex: 5,
      frame: 'polaroid',
      fit: 'cover',
      opacity: 1,
      animation: {
        entrance: 'fadeIn',
        duration: 0.8,
        delay: 0.2
      }
    });
  }

  // If card has no text elements, populate from coverTitle and message
  if (!normalized.elements.some(e => e.type === 'text')) {
    if (normalized.coverTitle) {
      normalized.elements.push({
        id: 'el_title_' + Date.now(),
        type: 'text',
        side: 'front',
        text: normalized.coverTitle,
        x: 50,
        y: 46,
        width: 280,
        height: 110,
        fontSize: 24,
        fontWeight: 'bold',
        textAlign: 'center',
        zIndex: 20
      });
    }
    if (normalized.message) {
      normalized.elements.push({
        id: 'el_msg_' + Date.now(),
        type: 'text',
        side: 'inside',
        text: normalized.message,
        x: 50,
        y: 50,
        width: 300,
        height: 180,
        fontSize: 18,
        textAlign: 'center',
        zIndex: 20
      });
    }
  }

  return normalized;
};

export const saveToLocalCollection = (cardData) => {
  try {
    const existing = getLocalCollection();
    const normalized = normalizeCardData(cardData);
    const newCard = {
      ...normalized,
      savedAt: new Date().toISOString(),
      id: normalized.id || 'card_' + Date.now()
    };
    const updated = [newCard, ...existing.filter(c => c.id !== newCard.id)].slice(0, 40);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return true;
  } catch (e) {
    console.error('Failed to save card to local collection', e);
    // If quota exceeded, trim older items and retry
    try {
      const existing = getLocalCollection().slice(0, 10);
      const normalized = normalizeCardData(cardData);
      localStorage.setItem(STORAGE_KEY, JSON.stringify([normalized, ...existing]));
      return true;
    } catch (retryErr) {
      console.error('Storage quota completely full', retryErr);
      return false;
    }
  }
};

export const getLocalCollection = () => {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return data.map(normalizeCardData);
  } catch (e) {
    return [];
  }
};

export const deleteFromLocalCollection = (id) => {
  try {
    const existing = getLocalCollection();
    const filtered = existing.filter(c => c.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    return filtered;
  } catch (e) {
    return [];
  }
};

export const deleteCardFromCollection = deleteFromLocalCollection;

// Draft Autosaving
export const saveDraft = (cardData) => {
  try {
    const normalized = normalizeCardData(cardData);
    localStorage.setItem(DRAFT_KEY, JSON.stringify(normalized));
  } catch (e) {
    // Silent fail if quota full
  }
};

export const getSavedDraft = () => {
  try {
    const data = localStorage.getItem(DRAFT_KEY);
    if (!data) return null;
    const parsed = JSON.parse(data);
    if (parsed.elements && Array.isArray(parsed.elements)) {
      parsed.elements = parsed.elements.filter(el => el.type !== 'sticker' || el.userAdded === true);
    }
    return normalizeCardData(parsed);
  } catch (e) {
    return null;
  }
};

export const saveAnimatedDraft = (letterData) => {
  try {
    const normalized = normalizeAnimatedLetter(letterData);
    localStorage.setItem(ANIMATED_DRAFT_KEY, JSON.stringify(normalized));
  } catch (e) {
    // Silent fail if quota full
  }
};

export const getSavedAnimatedDraft = () => {
  try {
    const data = localStorage.getItem(ANIMATED_DRAFT_KEY);
    if (!data) return null;
    const parsed = JSON.parse(data);
    if (parsed.scenes && Array.isArray(parsed.scenes)) {
      parsed.scenes.forEach(sc => {
        if (sc.elements && Array.isArray(sc.elements)) {
          sc.elements = sc.elements.filter(el => el.type !== 'sticker' || el.userAdded === true);
        }
      });
    }
    return normalizeAnimatedLetter(parsed);
  } catch (e) {
    return null;
  }
};

// Global Asset Library persistence
export const getStoredAssets = () => {
  try {
    return JSON.parse(localStorage.getItem(ASSETS_KEY) || '[]');
  } catch (e) {
    return [];
  }
};

export const saveAssetToLibrary = (asset) => {
  try {
    const existing = getStoredAssets();
    const updated = [asset, ...existing.filter(a => a.id !== asset.id)].slice(0, 30);
    localStorage.setItem(ASSETS_KEY, JSON.stringify(updated));
    return updated;
  } catch (e) {
    console.error('Failed to save asset to library', e);
    return getStoredAssets();
  }
};

export const deleteAssetFromLibrary = (assetId) => {
  try {
    const existing = getStoredAssets();
    const updated = existing.filter(a => a.id !== assetId);
    localStorage.setItem(ASSETS_KEY, JSON.stringify(updated));
    return updated;
  } catch (e) {
    return [];
  }
};

// Custom User Templates Persistence
const CUSTOM_TEMPLATES_KEY = 'khat_custom_templates';

export const getCustomTemplates = () => {
  try {
    return JSON.parse(localStorage.getItem(CUSTOM_TEMPLATES_KEY) || '[]');
  } catch (e) {
    return [];
  }
};

export const saveCustomTemplate = (templateData) => {
  try {
    const existing = getCustomTemplates();
    const newTpl = {
      ...templateData,
      id: templateData.id || 'custom_tpl_' + Date.now(),
      createdAt: new Date().toISOString()
    };
    const updated = [newTpl, ...existing.filter(t => t.id !== newTpl.id)];
    localStorage.setItem(CUSTOM_TEMPLATES_KEY, JSON.stringify(updated));
    return newTpl;
  } catch (e) {
    console.error('Failed to save custom template', e);
    return null;
  }
};

export const deleteCustomTemplate = (id) => {
  try {
    const existing = getCustomTemplates();
    const filtered = existing.filter(t => t.id !== id);
    localStorage.setItem(CUSTOM_TEMPLATES_KEY, JSON.stringify(filtered));
    return filtered;
  } catch (e) {
    return [];
  }
};

const USER_ID_KEY = 'khat_user_id';

export const getOrGenerateUserId = () => {
  try {
    if (typeof localStorage !== 'undefined') {
      let id = localStorage.getItem(USER_ID_KEY);
      if (!id) {
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        id = `KHAT-${randomNum}`;
        localStorage.setItem(USER_ID_KEY, id);
      }
      return id;
    }
    return 'KHAT-1001';
  } catch (e) {
    return 'KHAT-1001';
  }
};


