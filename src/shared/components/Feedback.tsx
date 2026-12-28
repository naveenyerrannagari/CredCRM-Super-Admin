import { normalizeError } from '../api/errors';
export function Loading() {
  return <p role="status">Loading…</p>;
}
export function Failure({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert">
      <p>{normalizeError(error).message}</p>
      <button onClick={retry}>Try again</button>
    </div>
  );
}
