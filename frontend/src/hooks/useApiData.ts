import { useCallback, useEffect, useState } from 'react';
import { isServerFailure } from '../api/errors';
import { onServerReady } from '../utils/serverActivity';

interface Result<T> {
  request: string;
  data?: T;
  error?: unknown;
}

/**
 * Loads data and reports loading and error states.
 * `key` identifies the request: the data is fetched again when it changes.
 */
export function useApiData<T>(key: string, fetcher: () => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<T>>();
  const request = `${key}#${attempt}`;

  useEffect(() => {
    let active = true;
    // An answer to an outdated request is ignored.
    fetcher().then(
      (data) => active && setResult({ request, data }),
      (error: unknown) => active && setResult({ request, error }),
    );
    return () => {
      active = false;
    };
    // The fetcher is a new function on every render: "request" says when to call it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);

  const reload = useCallback(() => setAttempt((count) => count + 1), []);
  const current = result?.request === request ? result : undefined;

  // A request that failed because the server was asleep is sent again once it answers.
  const failedOnServer = isServerFailure(current?.error);
  useEffect(() => {
    if (failedOnServer) return onServerReady(reload);
  }, [failedOnServer, reload]);

  return { data: current?.data, error: current?.error, loading: !current, reload };
}
