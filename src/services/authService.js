// Authentication service for Khat For You
import { getOrGenerateUserId } from './shareService.js';

const AUTH_USER_KEY = 'khat_auth_user';

export const getCurrentUser = () => {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(AUTH_USER_KEY);
      if (raw) return JSON.parse(raw);
    }
  } catch (e) {
    console.error('Failed to get current user', e);
  }

  // Fallback to guest user with persistent Khat ID
  const guestId = getOrGenerateUserId();
  return {
    id: guestId,
    name: 'Guest Creator',
    email: '',
    username: guestId.toLowerCase().replace('-', '_'),
    isLoggedIn: false
  };
};

export const loginUser = ({ emailOrUsername, password }) => {
  if (!emailOrUsername || !emailOrUsername.trim()) {
    throw new Error('Please enter your email or username');
  }
  if (!password || password.length < 3) {
    throw new Error('Please enter a valid password');
  }

  const cleanName = emailOrUsername.trim();
  const userId = `KHAT-${Math.floor(1000 + Math.random() * 9000)}`;

  const userData = {
    id: userId,
    name: cleanName.includes('@') ? cleanName.split('@')[0] : cleanName,
    email: cleanName.includes('@') ? cleanName : `${cleanName.toLowerCase()}@khatforyou.com`,
    username: cleanName.toLowerCase().replace(/[^a-z0-9_]/g, '_'),
    isLoggedIn: true,
    loginAt: new Date().toISOString()
  };

  try {
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(userData));
    localStorage.setItem('khat_user_id', userData.id);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('khat:auth_changed', { detail: userData }));
    }
  } catch (e) {
    console.error('Failed to save auth state', e);
  }

  return userData;
};

export const registerUser = ({ fullName, emailOrUsername, password }) => {
  if (!fullName || !fullName.trim()) {
    throw new Error('Please enter your full name');
  }
  if (!emailOrUsername || !emailOrUsername.trim()) {
    throw new Error('Please enter an email or username');
  }
  if (!password || password.length < 4) {
    throw new Error('Password must be at least 4 characters');
  }

  const cleanFullName = fullName.trim();
  const cleanEmail = emailOrUsername.trim();
  const userId = `KHAT-${Math.floor(1000 + Math.random() * 9000)}`;

  const userData = {
    id: userId,
    name: cleanFullName,
    email: cleanEmail.includes('@') ? cleanEmail : `${cleanEmail.toLowerCase()}@khatforyou.com`,
    username: cleanEmail.toLowerCase().replace(/[^a-z0-9_]/g, '_'),
    isLoggedIn: true,
    registeredAt: new Date().toISOString()
  };

  try {
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(userData));
    localStorage.setItem('khat_user_id', userData.id);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('khat:auth_changed', { detail: userData }));
    }
  } catch (e) {
    console.error('Failed to register user', e);
  }

  return userData;
};

export const logoutUser = () => {
  try {
    localStorage.removeItem(AUTH_USER_KEY);
    const newGuestId = `KHAT-${Math.floor(1000 + Math.random() * 9000)}`;
    localStorage.setItem('khat_user_id', newGuestId);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('khat:auth_changed', { detail: null }));
    }
  } catch (e) {
    console.error('Failed to logout', e);
  }
};

