import { dataSource } from '../../shared/api/dataSource';
import { RequestError } from '../../shared/api/errors';

export interface Credentials {
  email: string;
  password: string;
}
export interface LoginSuccessData {
  authenticated: true;
  token: string;
  email: string;
  name: string;
}
export interface LoginResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: LoginSuccessData | null;
}

function isValidLoginResponse(response: unknown): response is LoginResponse & {
  success: true;
  data: LoginSuccessData;
} {
  if (!response || typeof response !== 'object') return false;
  const candidate = response as Partial<LoginResponse>;
  if (candidate.success !== true || !candidate.data || typeof candidate.data !== 'object') {
    return false;
  }
  return (
    candidate.data.authenticated === true &&
    typeof candidate.data.token === 'string' &&
    candidate.data.token.trim().length > 0
  );
}

export function signIn(credentials: Credentials, signal: AbortSignal) {
  const payload: Credentials = {
    email: credentials.email.trim(),
    password: credentials.password,
  };
  return dataSource<LoginResponse>(
    async (abortSignal) => {
      abortSignal.throwIfAborted();
      return {
        success: true,
        statusCode: 200,
        message: 'Signed in successfully.',
        data: {
          authenticated: true,
          token: 'mock-session-token',
          email: payload.email,
          name: '',
        },
      };
    },
    async (client, abortSignal) => {
      const { data } = await client.post<LoginResponse>('/auth/login', payload, {
        signal: abortSignal,
      });
      if (!isValidLoginResponse(data)) {
        throw new RequestError('Invalid authentication response from server.');
      }
      return data;
    },
  )(signal);
}
