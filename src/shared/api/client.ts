import axios from 'axios';
import { env, type Settings } from '../../config/env';
import { normalizeError } from './errors';
export interface AuthHooks {
  getAccessToken?: () => string | undefined;
  onUnauthorized?: () => void;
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
    const token = auth.getAccessToken?.();
    if (token) request.headers.set('Authorization', `Bearer ${token}`);
    return request;
  });
  client.interceptors.response.use(
    (response) => response,
    (error: unknown) => {
      if (axios.isCancel(error)) throw error;
      const failure = normalizeError(error);
      if (failure.status === 401) auth.onUnauthorized?.();
      throw failure;
    },
  );
  return client;
}
// Connect the application's session provider here once authentication is agreed.
export const apiClient = createClient(env);
