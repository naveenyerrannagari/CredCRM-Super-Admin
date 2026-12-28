import { dataSource } from '../../shared/api/dataSource';
import { mockAdmin } from './auth.mock';

export interface Credentials {
  email: string;
  password: string;
}
export interface LoginResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: { authenticated: true } | null;
}

export function signIn(credentials: Credentials, signal: AbortSignal) {
  // Supply the remote adapter here once the Spring Boot contract is available.
  return dataSource<LoginResponse>(async (signal) => {
    await new Promise<void>((resolve, reject) => {
      signal.throwIfAborted();
      const timer = setTimeout(resolve, 600);
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(timer);
          reject(signal.reason);
        },
        { once: true },
      );
    });
    const valid =
      credentials.email === mockAdmin.email && credentials.password === mockAdmin.password;
    const response: LoginResponse = valid
      ? {
          success: true,
          statusCode: 200,
          message: 'Signed in successfully.',
          data: { authenticated: true },
        }
      : { success: false, statusCode: 401, message: 'Invalid email or password.', data: null };
    // Only the mock's fixed response can be logged, never request fields or remote data.
    if (import.meta.env.DEV && import.meta.env.MODE !== 'testing')
      console.info('Mock sign-in', response);
    return response;
  })(signal);
}
