import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type FieldValues, type DefaultValues } from 'react-hook-form';
import type { z } from 'zod';
// Keep browser inputs and parsed submit values distinct for transforming schemas.
export function useValidatedForm<Input extends FieldValues, Output extends FieldValues>(
  schema: z.ZodType<Output, Input>,
  defaultValues: DefaultValues<Input>,
) {
  return useForm<Input, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues,
    mode: 'onBlur',
  });
}
