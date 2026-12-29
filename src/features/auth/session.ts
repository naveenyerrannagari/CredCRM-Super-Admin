import { env } from '../../config/env';

const tokenKey = 'credcrm.auth.token';
const userEmailKey = 'credcrm.auth.email';
const userNameKey = 'credcrm.auth.name';
const expiresAtKey = 'credcrm.auth.expiresAt';
const sessionExpiredKey = 'credcrm.auth.expired';
const emailKey = 'credcrm.mock.rememberedEmail';
const mockSessionKey = 'credcrm.mock.session';
const DEFAULT_TOKEN_TTL_MS = 60 * 60 * 1000;

export interface SessionData {
  token: string;
  email: string;
  name: string;
}

export interface SessionUser {
  email: string;
  name: string;
}

function decodeJwtExpiryMs(token: string): number | undefined {
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[1]) return undefined;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload: unknown = JSON.parse(atob(padded));
    if (payload && typeof payload === 'object' && 'exp' in payload) {
      const exp = (payload as { exp?: unknown }).exp;
      if (typeof exp === 'number' && Number.isFinite(exp)) return exp * 1000;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function clearAuthStorage() {
  sessionStorage.removeItem(tokenKey);
  sessionStorage.removeItem(userEmailKey);
  sessionStorage.removeItem(userNameKey);
  sessionStorage.removeItem(expiresAtKey);
  sessionStorage.removeItem(mockSessionKey);
}

export function getAccessToken(): string | undefined {
  if (env.VITE_DATA_SOURCE !== 'api') return undefined;
  const token = sessionStorage.getItem(tokenKey)?.trim();
  if (!token) return undefined;
  const rawExpiry = sessionStorage.getItem(expiresAtKey);
  const expiresAt = rawExpiry ? Number(rawExpiry) : NaN;
  if (!Number.isFinite(expiresAt) || Date.now() >= expiresAt) {
    clearAuthStorage();
    sessionStorage.setItem(sessionExpiredKey, '1');
    return undefined;
  }
  return token;
}

export function getSessionUser(): SessionUser | null {
  if (env.VITE_DATA_SOURCE === 'api') {
    if (!getAccessToken()) return null;
    const email = sessionStorage.getItem(userEmailKey) ?? '';
    const name = sessionStorage.getItem(userNameKey) ?? '';
    if (!email && !name) return null;
    return { email, name };
  }
  return null;
}

export function isSignedIn() {
  if (env.VITE_DATA_SOURCE === 'api') return Boolean(getAccessToken());
  return sessionStorage.getItem(mockSessionKey) === 'active';
}

export function rememberedEmail() {
  return sessionStorage.getItem(emailKey) ?? '';
}

export function startSession(session: SessionData | string, remember: boolean) {
  if (typeof session === 'string') {
    if (remember) sessionStorage.setItem(emailKey, session);
    else sessionStorage.removeItem(emailKey);
    sessionStorage.setItem(mockSessionKey, 'active');
    return;
  }
  const token = session.token.trim();
  if (!token) throw new Error('A valid token is required to start a session.');
  const email = session.email.trim();
  const name = session.name.trim();
  const expiresAt = decodeJwtExpiryMs(token) ?? Date.now() + DEFAULT_TOKEN_TTL_MS;
  if (remember && email) sessionStorage.setItem(emailKey, email);
  else sessionStorage.removeItem(emailKey);
  sessionStorage.setItem(tokenKey, token);
  sessionStorage.setItem(userEmailKey, email);
  sessionStorage.setItem(userNameKey, name);
  sessionStorage.setItem(expiresAtKey, String(expiresAt));
  sessionStorage.removeItem(sessionExpiredKey);
  sessionStorage.removeItem(mockSessionKey);
}

export function markSessionExpired() {
  sessionStorage.setItem(sessionExpiredKey, '1');
}

export function hasSessionExpired(): boolean {
  return sessionStorage.getItem(sessionExpiredKey) === '1';
}

export function consumeSessionExpired(): boolean {
  const expired = hasSessionExpired();
  if (expired) sessionStorage.removeItem(sessionExpiredKey);
  return expired;
}

export function endSession() {
  clearAuthStorage();
  sessionStorage.removeItem(sessionExpiredKey);
}
