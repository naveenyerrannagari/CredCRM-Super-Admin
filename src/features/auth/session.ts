import { env } from '../../config/env';

const sessionKey = 'credcrm.mock.session';
const emailKey = 'credcrm.mock.rememberedEmail';

export function isSignedIn() {
  return env.VITE_DATA_SOURCE === 'mock' && sessionStorage.getItem(sessionKey) === 'active';
}
export function rememberedEmail() {
  return sessionStorage.getItem(emailKey) ?? '';
}
export function startSession(email: string, remember: boolean) {
  if (remember) sessionStorage.setItem(emailKey, email);
  else sessionStorage.removeItem(emailKey);
  sessionStorage.setItem(sessionKey, 'active');
}
export function endSession() {
  sessionStorage.removeItem(sessionKey);
}
