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
it('does not attach Authorization header to /auth/login', async () => {
  const getAccessToken = vi.fn(() => 'should-not-be-sent');
  const client = createClient(config, { getAccessToken });
  const response = await client.post(
    '/auth/login',
    { email: 'admin@example.com', password: 'secret' },
    {
      adapter: async (request) => ({
        data: { success: true, statusCode: 200, message: 'OK', data: null },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: request,
      }),
    },
  );
  expect(getAccessToken).not.toHaveBeenCalled();
  expect(response.config.headers.get('Authorization')).toBeUndefined();
});
it('returns backend message on /auth/login 401 without calling onUnauthorized', async () => {
  const onUnauthorized = vi.fn();
  const client = createClient(config, { onUnauthorized });
  await expect(
    client.post(
      '/auth/login',
      { email: 'admin@example.com', password: 'wrong' },
      {
        adapter: async (request) => {
          throw {
            isAxiosError: true,
            config: request,
            response: {
              status: 401,
              data: {
                success: false,
                statusCode: 401,
                message: 'Invalid email or password.',
                data: null,
              },
            },
          };
        },
      },
    ),
  ).rejects.toMatchObject({ status: 401, message: 'Invalid email or password.' });
  expect(onUnauthorized).not.toHaveBeenCalled();
});
it('returns backend message on /auth/login 400 validation errors', async () => {
  const client = createClient(config);
  await expect(
    client.post(
      '/auth/login',
      { email: '', password: 'secret' },
      {
        adapter: async (request) => {
          throw {
            isAxiosError: true,
            config: request,
            response: {
              status: 400,
              data: {
                success: false,
                statusCode: 400,
                message: 'Email is required',
                data: null,
              },
            },
          };
        },
      },
    ),
  ).rejects.toMatchObject({ status: 400, message: 'Email is required' });
});
it('triggers onUnauthorized on protected 401 even with an empty body', async () => {
  const onUnauthorized = vi.fn();
  const client = createClient(config, { onUnauthorized });
  await expect(
    client.get('/dashboard', {
      adapter: async (request) => {
        throw { isAxiosError: true, config: request, response: { status: 401, data: '' } };
      },
    }),
  ).rejects.toMatchObject({ status: 401, message: 'Please sign in again.' });
  expect(onUnauthorized).toHaveBeenCalledOnce();
});
it('returns backend validation message on POST /tenants 400 errors', async () => {
  const client = createClient(config, { getAccessToken: () => 'jwt-token' });
  await expect(
    client.post(
      '/tenants',
      { name: 'Test' },
      {
        adapter: async (request) => {
          expect(request.headers.get('Authorization')).toBe('Bearer jwt-token');
          throw {
            isAxiosError: true,
            config: request,
            response: {
              status: 400,
              data: {
                success: false,
                statusCode: 400,
                message: 'Enter a 10-digit mobile number.',
                data: null,
              },
            },
          };
        },
      },
    ),
  ).rejects.toMatchObject({ status: 400, message: 'Enter a 10-digit mobile number.' });
});
it('returns backend message on POST /demos and PATCH invoice status 404 errors', async () => {
  const client = createClient(config, { getAccessToken: () => 'jwt-token' });
  await expect(
    client.post(
      '/demos',
      { tenantId: 'TEN-999' },
      {
        adapter: async (request) => {
          throw {
            isAxiosError: true,
            config: request,
            response: {
              status: 404,
              data: { success: false, statusCode: 404, message: 'Tenant not found.', data: null },
            },
          };
        },
      },
    ),
  ).rejects.toMatchObject({ status: 404, message: 'Tenant not found.' });
  await expect(
    client.patch(
      '/billing/invoices/INV-999/status',
      { status: 'Paid' },
      {
        adapter: async (request) => {
          throw {
            isAxiosError: true,
            config: request,
            response: {
              status: 404,
              data: { success: false, statusCode: 404, message: 'Invoice not found.', data: null },
            },
          };
        },
      },
    ),
  ).rejects.toMatchObject({ status: 404, message: 'Invoice not found.' });
});
