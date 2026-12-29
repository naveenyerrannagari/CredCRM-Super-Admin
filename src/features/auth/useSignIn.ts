import { useEffect, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { paths } from '../../app/paths';
import { env } from '../../config/env';
import { RequestError } from '../../shared/api/errors';
import { useValidatedForm } from '../../shared/forms/useValidatedForm';
import { signIn } from './auth.service';
import { rememberedEmail, startSession } from './session';

const schema = z.object({
  email:
    env.VITE_DATA_SOURCE === 'api'
      ? z.string().trim().min(1, 'Email is required').pipe(z.email('Enter a valid email address.'))
      : z.string().trim(),
  password: env.VITE_DATA_SOURCE === 'api' ? z.string().min(1, 'Password is required') : z.string(),
  remember: z.boolean(),
});

export function useSignIn() {
  const navigate = useNavigate();
  const email = rememberedEmail();
  const form = useValidatedForm(schema, { email, password: '', remember: Boolean(email) });
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const mutation = useMutation({
    gcTime: 0,
    mutationFn: async (values: z.output<typeof schema>) => {
      const controller = new AbortController();
      request.current = controller;
      const trimmedEmail = values.email.trim();
      const result = await signIn(
        { email: trimmedEmail, password: values.password },
        controller.signal,
      );
      controller.signal.throwIfAborted();
      if (env.VITE_DATA_SOURCE === 'api') {
        const token = result.data?.token?.trim() ?? '';
        if (!result.success || !result.data?.authenticated || !token) {
          throw new RequestError('Invalid authentication response from server.');
        }
        startSession(
          {
            token,
            email: result.data.email?.trim() || trimmedEmail,
            name: result.data.name?.trim() || '',
          },
          values.remember,
        );
      } else if (result.success) {
        startSession(trimmedEmail, values.remember);
      }
      return result;
    },
    onSuccess(result) {
      if (result.success)
        void navigate(paths.dashboard, { replace: true, state: { signedIn: true } });
      else form.setError('root', { message: result.message || 'Invalid email or password.' });
    },
    onError(error) {
      form.setError('root', {
        message:
          error instanceof RequestError ? error.message : 'Unable to sign in. Please try again.',
      });
    },
  });
  const submit = form.handleSubmit(async (values) => {
    if (mutation.isPending) return;
    await mutation.mutateAsync(values).catch(() => undefined);
    mutation.reset();
  });
  return { form, submit, pending: mutation.isPending };
}
