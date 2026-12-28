import { expect, it, vi } from 'vitest';
import { env } from '../../config/env';
import { parseEnv } from '../../config/settings';
import { createClient } from './client';
import { normalizeError } from './errors';
import { dataSource } from './dataSource';
const config = parseEnv({
  ...env,
  VITE_DATA_SOURCE: 'api',
  VITE_API_BASE_URL: 'https://example.invalid',
});
it('rejects API mode without a valid base URL', () => {
  expect(() => parseEnv({ ...config, VITE_API_BASE_URL: '' })).toThrow();
});
it('uses the fixture without invoking the API adapter', async () => {
  const remote = vi.fn();
  expect(await dataSource(async () => 42, remote)(new AbortController().signal)).toBe(42);
  expect(remote).not.toHaveBeenCalled();
});
it('blocks requests before transport in mock mode', async () => {
  const adapter = vi.fn();
  await expect(createClient(env).get('/test', { adapter })).rejects.toThrow();
  expect(adapter).not.toHaveBeenCalled();
});
it('passes the current token and configured timeout to the adapter', async () => {
  const client = createClient(config, { getAccessToken: () => 'fixture' });
  const response = await client.get('/test', {
    adapter: async (request) => ({
      data: null,
      status: 200,
      statusText: 'OK',
      headers: {},
      config: request,
    }),
  });
  expect(response.config.headers.get('Authorization')).toBe('Bearer fixture');
  expect(response.config.timeout).toBe(config.VITE_REQUEST_TIMEOUT_MS);
});
it('blocks absolute endpoints before acquiring a token', async () => {
  const getAccessToken = vi.fn();
  await expect(
    createClient(config, { getAccessToken }).get('https://example.invalid', {
      adapter: async () => {
        throw new Error('Unexpected transport');
      },
    }),
  ).rejects.toThrow();
  expect(getAccessToken).not.toHaveBeenCalled();
});
it('signals expired sessions without exposing response details', async () => {
  const onUnauthorized = vi.fn();
  const client = createClient(config, { onUnauthorized });
  await expect(
    client.get('/test', {
      adapter: async () => {
        throw { isAxiosError: true, response: { status: 401, data: 'private' } };
      },
    }),
  ).rejects.toMatchObject({ status: 401, message: 'Please sign in again.' });
  expect(onUnauthorized).toHaveBeenCalledOnce();
});
it('maps timeouts to a retry message', () => {
  expect(normalizeError({ isAxiosError: true, code: 'ECONNABORTED' }).message).toContain(
    'timed out',
  );
});
