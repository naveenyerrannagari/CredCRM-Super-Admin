import axios, { isAxiosError } from 'axios';
import { env, type Settings } from '../../config/env';
import { extractErrorMessage, normalizeError, RequestError } from './errors';
export interface AuthHooks {
  getAccessToken?: () => string | undefined;
  onUnauthorized?: () => void;
}
function isLoginRequest(url?: string) {
  return url === '/auth/login';
}
function isCreateTenantRequest(url?: string, method?: string) {
  return url === '/tenants' && method?.toLowerCase() === 'post';
}
function isMutationWithValidation(url?: string, method?: string) {
  const m = method?.toLowerCase();
  if (!url || !m) return false;
  return (
    (url === '/demos' && m === 'post') ||
    (url === '/billing/invoices' && m === 'post') ||
    (/^\/billing\/invoices\/[^/]+\/status$/.test(url) && m === 'patch')
  );
}
export function createClient(config: Settings, auth: AuthHooks = {}) {
  const client = axios.create({
    baseURL: config.VITE_API_BASE_URL,
    timeout: config.VITE_REQUEST_TIMEOUT_MS,
  });
  client.interceptors.request.use((request) => {
    // Block accidental network calls in mock mode and restrict tokens to relative endpoints.
    if (config.VITE_DATA_SOURCE === 'mock') throw new Error('HTTP disabled in mock mode');
    if (
      !request.url ||
      !/^\/(?![/\\])/.test(request.url) ||
      request.baseURL !== config.VITE_API_BASE_URL
    )
      throw new Error('Use a relative API path starting with /');
    if (!isLoginRequest(request.url)) {
      const token = auth.getAccessToken?.();
      if (token) request.headers.set('Authorization', `Bearer ${token}`);
    }
    return request;
  });
  client.interceptors.response.use(
    (response) => response,
    (error: unknown) => {
      if (axios.isCancel(error)) throw error;
      if (isAxiosError(error) && isLoginRequest(error.config?.url)) {
        const status = error.response?.status;
        if (status === 400 || status === 401) {
          const message =
            extractErrorMessage(error) ??
            (status === 401
              ? 'Invalid email or password.'
              : 'The request failed. Please try again.');
          throw new RequestError(message, status);
        }
      }
      if (isAxiosError(error) && isCreateTenantRequest(error.config?.url, error.config?.method)) {
        if (error.response?.status === 400) {
          throw new RequestError(
            extractErrorMessage(error) ?? 'Please check the tenant details and try again.',
            400,
          );
        }
      }
      if (
        isAxiosError(error) &&
        isMutationWithValidation(error.config?.url, error.config?.method)
      ) {
        const status = error.response?.status;
        if (status === 400 || status === 404) {
          throw new RequestError(
            extractErrorMessage(error) ?? 'The request failed. Please try again.',
            status,
          );
        }
      }
      const failure = normalizeError(error);
      if (failure.status === 401) auth.onUnauthorized?.();
      throw failure;
    },
  );
  return client;
}
const activeAuth: AuthHooks = {};
export function configureClientAuth(hooks: AuthHooks) {
  activeAuth.getAccessToken = hooks.getAccessToken;
  activeAuth.onUnauthorized = hooks.onUnauthorized;
}
export const apiClient = createClient(env, {
  getAccessToken: () => activeAuth.getAccessToken?.(),
  onUnauthorized: () => activeAuth.onUnauthorized?.(),
});
