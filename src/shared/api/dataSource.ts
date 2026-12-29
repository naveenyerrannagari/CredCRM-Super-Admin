import { env } from '../../config/env';
import { apiClient } from './client';
export type Loader<T> = (signal: AbortSignal) => Promise<T>;
// Feature services provide both implementations once an API contract exists.
export function dataSource<T>(
  mock: Loader<T>,
  remote?: (client: typeof apiClient, signal: AbortSignal) => Promise<T>,
): Loader<T> {
  // Keep unrelated modules on their mock loaders until their backend adapters are added.
  if (env.VITE_DATA_SOURCE === 'mock' || !remote) return mock;
  return async (signal) => remote(apiClient, signal);
}
