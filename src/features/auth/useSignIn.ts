import { useEffect, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { paths } from '../../app/paths';
import { useValidatedForm } from '../../shared/forms/useValidatedForm';
import { signIn } from './auth.service';
import { rememberedEmail, startSession } from './session';

const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter your work email.')
    .pipe(z.email('Enter a valid email address.')),
  password: z.string().min(1, 'Enter your password.'),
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
      const result = await signIn(values, controller.signal);
      controller.signal.throwIfAborted();
      if (result.success) startSession(values.email, values.remember);
      return result;
    },
    onSuccess(result) {
      if (result.success)
        void navigate(paths.dashboard, { replace: true, state: { signedIn: true } });
      else form.setError('root', { message: result.message });
    },
    onError() {
      form.setError('root', { message: 'Unable to sign in. Please try again.' });
    },
  });
  const submit = form.handleSubmit(async (values) => {
    if (mutation.isPending) return;
    await mutation.mutateAsync(values).catch(() => undefined);
    mutation.reset();
  });
  return { form, submit, pending: mutation.isPending };
}
