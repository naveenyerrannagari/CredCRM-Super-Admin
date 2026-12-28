import { env } from '../../config/env';
import { apiClient } from './client';
import { RequestError } from './errors';
export type Loader<T> = (signal: AbortSignal) => Promise<T>;
// Feature services provide both implementations once an API contract exists.
export function dataSource<T>(
  mock: Loader<T>,
  remote?: (client: typeof apiClient, signal: AbortSignal) => Promise<T>,
): Loader<T> {
  if (env.VITE_DATA_SOURCE === 'mock') return mock;
  return async (signal) => {
    if (!remote) throw new RequestError('This API has not been connected yet.');
    return remote(apiClient, signal);
  };
}
