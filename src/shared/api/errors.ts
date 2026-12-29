import { isAxiosError } from 'axios';
export class RequestError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}
export function extractErrorMessage(error: unknown): string | undefined {
  if (!isAxiosError(error)) return undefined;
  const data: unknown = error.response?.data;
  if (data && typeof data === 'object' && 'message' in data) {
    const message = (data as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim().length > 0) return message.trim();
  }
  return undefined;
}
// Never expose raw server messages or request configuration to the page.
export function normalizeError(error: unknown): RequestError {
  if (error instanceof RequestError) return error;
  if (isAxiosError(error)) {
    const status = error.response?.status;
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT')
      return new RequestError('The request timed out. Please try again.');
    if (status === 401) return new RequestError('Please sign in again.', status);
    if (status === 403) return new RequestError('You do not have access to this resource.', status);
    if (!error.response)
      return new RequestError('Could not reach the server. Check your connection.');
    return new RequestError('The request failed. Please try again.', status);
  }
  return new RequestError('Something went wrong. Please try again.');
}
