// Authentication service for Khat For You
import { getOrGenerateUserId } from './shareService.js';

const AUTH_USER_KEY = 'khat_auth_user';
const AUTH_USERS_REGISTRY_KEY = 'khat_registered_users';

// Pre-seeded demo creators so testing and default accounts are immediately available
const DEFAULT_PRESEEDED_USERS = [
  {
    id: 'KHAT-1001',
    name: 'Nirjari Purohit',
    email: 'nirjari24@okaxis',
    username: 'nirjari24',
    password: 'password123',
    registeredAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'KHAT-1002',
    name: 'Demo Creator',
    email: 'demo@khatforyou.com',
    username: 'democreator',
    password: 'password123',
    registeredAt: '2026-01-01T00:00:00.000Z'
  }
];

export const getRegisteredUsers = () => {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(AUTH_USERS_REGISTRY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    }
  } catch (e) {
    console.error('Failed to get registered users registry', e);
  }

  // Initialize with preseeded demo users
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AUTH_USERS_REGISTRY_KEY, JSON.stringify(DEFAULT_PRESEEDED_USERS));
    }
  } catch { }

  return [...DEFAULT_PRESEEDED_USERS];
};

const saveRegisteredUsers = (users) => {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AUTH_USERS_REGISTRY_KEY, JSON.stringify(users));
    }
  } catch (e) {
    console.error('Failed to save registered users registry', e);
  }
};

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

  const cleanInput = emailOrUsername.trim().toLowerCase();
  const users = getRegisteredUsers();

  // Find user by email or username
  let user = users.find((u) => {
    const userEmail = (u.email || '').toLowerCase();
    const userUsername = (u.username || '').toLowerCase();
    return userEmail === cleanInput || userUsername === cleanInput;
  });

  // Handle demo social logins (Google, Apple) seamlessly
  if (!user && (cleanInput.includes('@google.com') || cleanInput.includes('@apple.com'))) {
    const demoName = cleanInput.includes('google') ? 'Google Lover' : 'Apple User';
    return registerUser({
      fullName: demoName,
      emailOrUsername: cleanInput,
      password: password || 'password123'
    });
  }

  // Reject unregistered users
  if (!user) {
    throw new Error('No account found with this email or username. Please register first.');
  }

  // Verify password
  if (user.password && user.password !== password) {
    throw new Error('Incorrect password. Please try again.');
  }

  const userData = {
    id: user.id,
    name: user.name,
    email: user.email,
    username: user.username,
    isLoggedIn: true,
    loginAt: new Date().toISOString()
  };

  try {
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(userData));
    localStorage.setItem('khat_user_id', userData.id);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('khat:auth_changed', { detail: userData }));
    }

    // Background sync with server
    fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailOrUsername: cleanInput, password })
    }).catch(() => { });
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
  const cleanEmail = emailOrUsername.trim().toLowerCase();
  const users = getRegisteredUsers();

  // Check if account already exists
  const existing = users.find((u) => {
    const userEmail = (u.email || '').toLowerCase();
    const userUsername = (u.username || '').toLowerCase();
    return userEmail === cleanEmail || userUsername === cleanEmail.replace(/[^a-z0-9_]/g, '_');
  });

  if (existing) {
    throw new Error('An account with this email or username already exists. Please log in.');
  }

  // Adopt existing persistent guest user ID or generate permanent new KHAT- ID
  let userId = null;
  try {
    const stored = localStorage.getItem('khat_user_id');
    if (stored && stored.startsWith('KHAT-') && !users.some((u) => u.id === stored)) {
      userId = stored;
    }
  } catch { }

  if (!userId) {
    userId = `KHAT-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  const newRegisteredUser = {
    id: userId,
    name: cleanFullName,
    email: cleanEmail.includes('@') ? cleanEmail : `${cleanEmail}@khatforyou.com`,
    username: cleanEmail.replace(/[^a-z0-9_]/g, '_'),
    password: password,
    registeredAt: new Date().toISOString()
  };

  const updatedUsers = [...users, newRegisteredUser];
  saveRegisteredUsers(updatedUsers);

  const userData = {
    id: newRegisteredUser.id,
    name: newRegisteredUser.name,
    email: newRegisteredUser.email,
    username: newRegisteredUser.username,
    isLoggedIn: true,
    registeredAt: newRegisteredUser.registeredAt
  };

  try {
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(userData));
    localStorage.setItem('khat_user_id', userData.id);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('khat:auth_changed', { detail: userData }));
    }

    // Background sync with server
    fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newRegisteredUser)
    }).catch(() => { });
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
