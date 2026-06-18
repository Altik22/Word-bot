import { useState, useCallback } from 'react';

interface AsyncActionState<T> {
  loading: boolean;
  result: T | null;
  run: () => Promise<void>;
  reset: () => void;
}

export function useAsyncAction<T>(
  action: () => Promise<T>,
  label: string,
): AsyncActionState<T> {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<T | null>(null);

  const run = useCallback(async () => {
    setLoading(true);
    try {
      const data = await action();
      setResult(data);
    } catch (error) {
      console.error(`${label} error:`, error);
    } finally {
      setLoading(false);
    }
  }, [action, label]);

  const reset = useCallback(() => {
    setResult(null);
  }, []);

  return { loading, result, run, reset };
}
