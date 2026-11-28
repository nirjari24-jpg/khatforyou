// Authentication service for Khat For You
import { getOrGenerateUserId } from './shareService.js';
import { syncUserPaidItems } from './paymentService.js';

const AUTH_USER_KEY = 'khat_auth_user';
const AUTH_USERS_REGISTRY_KEY = 'khat_registered_users';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Pre-seeded creators so default creator accounts are preserved
const DEFAULT_PRESEEDED_USERS = [
  {
    id: 'KHAT-1001',
    name: 'Nirjari Purohit',
    email: 'nirjari24@gmail.com',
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

  // Initialize with preseeded users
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

/**
 * Strict Login:
 * Old users can ONLY log in. Unregistered users MUST register first.
 * Email or Google only.
 */
export const loginUser = ({ email, emailOrUsername, password }) => {
  const rawInput = (email || emailOrUsername || '').trim().toLowerCase();

  if (!rawInput) {
    throw new Error('Please enter your email address');
  }
  if (!EMAIL_REGEX.test(rawInput)) {
    throw new Error('Please enter a valid email address (e.g. name@example.com)');
  }
  if (!password || password.length < 3) {
    throw new Error('Please enter a valid password');
  }

  const cleanEmail = rawInput;
  const users = getRegisteredUsers();

  // Find user strictly by email
  const user = users.find((u) => {
    const userEmail = (u.email || '').toLowerCase();
    const userUsername = (u.username || '').toLowerCase();
    return userEmail === cleanEmail || userUsername === cleanEmail.split('@')[0];
  });

  // Strict check: Unregistered users cannot log in!
  if (!user) {
    throw new Error('No account found with this email. Please register first.');
  }

  // Verify password (unless Google managed)
  if (user.password && user.password !== 'google_auth_oauth_managed' && user.password !== password) {
    throw new Error('Incorrect password. Please try again.');
  }

  const userData = {
    id: user.id,
    name: user.name,
    email: user.email,
    username: user.username || user.email.split('@')[0],
    isLoggedIn: true,
    loginAt: new Date().toISOString()
  };

  try {
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(userData));
    localStorage.setItem('khat_user_id', userData.id);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('khat:auth_changed', { detail: userData }));
    }

    // Sync paid items and backend
    syncUserPaidItems(userData).catch(() => {});
    fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, password })
    }).catch(() => {});
  } catch (e) {
    console.error('Failed to save auth state', e);
  }

  return userData;
};

/**
 * Strict Registration:
 * New users MUST register. Existing users are blocked with "already exists".
 * Email or Google only.
 */
export const registerUser = ({ fullName, email, emailOrUsername, password }) => {
  if (!fullName || !fullName.trim()) {
    throw new Error('Please enter your full name');
  }
  const rawEmail = (email || emailOrUsername || '').trim().toLowerCase();
  if (!rawEmail) {
    throw new Error('Please enter your email address');
  }
  if (!EMAIL_REGEX.test(rawEmail)) {
    throw new Error('Please enter a valid email address (e.g. name@example.com)');
  }
  if (!password || password.length < 4) {
    throw new Error('Password must be at least 4 characters');
  }

  const cleanFullName = fullName.trim();
  const cleanEmail = rawEmail;
  const users = getRegisteredUsers();

  // Strict check: Block duplicate registration
  const existing = users.find((u) => {
    const userEmail = (u.email || '').toLowerCase();
    return userEmail === cleanEmail;
  });

  if (existing) {
    throw new Error('An account with this email already exists. Please log in.');
  }

  // Generate permanent new KHAT- ID
  const userId = `KHAT-${Math.floor(1000 + Math.random() * 9000)}`;

  const newRegisteredUser = {
    id: userId,
    name: cleanFullName,
    email: cleanEmail,
    username: cleanEmail.split('@')[0].replace(/[^a-z0-9_]/g, '_'),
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

    // Sync with server
    fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newRegisteredUser)
    }).catch(() => {});
  } catch (e) {
    console.error('Failed to register user', e);
  }

  return userData;
};

/**
 * Strict Google Sign-in / Registration:
 * Enforces mode: 'login' (old users only) or 'register' (new users only).
 */
export const handleGoogleAuth = async ({ email, name, mode = 'login' }) => {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
    throw new Error('Please provide a valid Google email address');
  }

  const users = getRegisteredUsers();
  const existing = users.find((u) => (u.email || '').toLowerCase() === cleanEmail);

  if (mode === 'login') {
    if (!existing) {
      throw new Error(`No account found with Google email ${cleanEmail}. Please register first.`);
    }
    const userData = {
      id: existing.id,
      name: existing.name,
      email: existing.email,
      username: existing.username,
      isLoggedIn: true,
      loginAt: new Date().toISOString()
    };
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(userData));
    localStorage.setItem('khat_user_id', userData.id);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('khat:auth_changed', { detail: userData }));
    }
    syncUserPaidItems(userData).catch(() => {});
    fetch('/api/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, name, mode: 'login' })
    }).catch(() => {});
    return userData;
  } else {
    // mode === 'register'
    if (existing) {
      throw new Error(`An account with Google email ${cleanEmail} already exists. Please log in.`);
    }
    const userId = `KHAT-${Math.floor(1000 + Math.random() * 9000)}`;
    const newRegisteredUser = {
      id: userId,
      name: name ? name.trim() : cleanEmail.split('@')[0],
      email: cleanEmail,
      username: cleanEmail.split('@')[0].replace(/[^a-z0-9_]/g, '_'),
      authProvider: 'google',
      password: 'google_auth_oauth_managed',
      registeredAt: new Date().toISOString()
    };
    saveRegisteredUsers([...users, newRegisteredUser]);
    const userData = {
      id: newRegisteredUser.id,
      name: newRegisteredUser.name,
      email: newRegisteredUser.email,
      username: newRegisteredUser.username,
      isLoggedIn: true,
      registeredAt: newRegisteredUser.registeredAt
    };
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(userData));
    localStorage.setItem('khat_user_id', userData.id);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('khat:auth_changed', { detail: userData }));
    }
    fetch('/api/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, name, mode: 'register' })
    }).catch(() => {});
    return userData;
  }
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
