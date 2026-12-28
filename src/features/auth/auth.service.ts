import { dataSource } from '../../shared/api/dataSource';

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

export function signIn(_credentials: Credentials, signal: AbortSignal) {
  // Supply the remote adapter here once the Spring Boot POST /auth/login contract is available.
  return dataSource<LoginResponse>(async (abortSignal) => {
    abortSignal.throwIfAborted();
    return {
      success: true,
      statusCode: 200,
      message: 'Signed in successfully.',
      data: { authenticated: true },
    };
  })(signal);
}
