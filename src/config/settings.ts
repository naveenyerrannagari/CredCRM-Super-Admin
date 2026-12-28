import { z } from 'zod';
const settings = z.object({
  VITE_APP_ENV: z.enum(['local', 'development', 'staging', 'testing', 'production']),
  VITE_DATA_SOURCE: z.enum(['mock', 'api']),
  VITE_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().max(120000),
  VITE_API_BASE_URL: z.string().trim().default(''),
});
export type Settings = z.infer<typeof settings>;
export function parseEnv(input: unknown) {
  const config = settings.parse(input);
  // Keep mock builds independent of any backend address.
  if (config.VITE_DATA_SOURCE === 'api') {
    const url = new URL(config.VITE_API_BASE_URL);
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      throw new Error('Provide an HTTP(S) API base URL without credentials, query or fragment.');
  }
  return config;
}
