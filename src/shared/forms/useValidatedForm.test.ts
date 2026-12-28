import { act, renderHook, cleanup } from '@testing-library/react';
import { it, expect, vi, afterEach } from 'vitest';
import { z } from 'zod';
import { useValidatedForm } from './useValidatedForm';
afterEach(cleanup);
it('blocks blank values and submits parsed input', async () => {
  const schema = z.object({ value: z.string().trim().min(1) });
  const { result } = renderHook(() => useValidatedForm(schema, { value: '' }));
  const submit = vi.fn();
  await act(() => result.current.handleSubmit(submit)());
  expect(submit).not.toHaveBeenCalled();
  await act(async () => {
    result.current.setValue('value', '  sample ');
    await result.current.handleSubmit(submit)();
  });
  expect(submit.mock.calls[0]?.[0]).toEqual({ value: 'sample' });
});
