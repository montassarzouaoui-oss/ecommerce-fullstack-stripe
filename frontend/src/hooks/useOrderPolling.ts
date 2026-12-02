import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/errors';
import { getOrder } from '../api/orders';
import type { Order } from '../types';
import { readCartId } from '../utils/cartStorage';

export const POLL_INTERVAL_MS = 2000;
export const MAX_ATTEMPTS = 30;

interface PollResult {
  run: string;
  order?: Order;
  error?: unknown;
  /** True once polling has stopped without a final status. */
  gaveUp?: boolean;
}

/** An unknown or malformed order id: asking again cannot help. */
const isPermanent = (error: unknown) =>
  error instanceof ApiError && (error.status === 404 || error.status === 400);

/**
 * Reads an order repeatedly until the webhook has settled it.
 * `expectSuccess`: Stripe said the payment succeeded, so a "failed" status left over
 * from an earlier attempt is not final yet.
 */
export function useOrderPolling(orderId: string, expectSuccess: boolean) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<PollResult>();
  const run = `${orderId}|${expectSuccess}|${attempt}`;

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let count = 0;

    const isFinal = ({ status }: Order) =>
      ['paid', 'confirmed', 'cancelled'].includes(status) ||
      (status === 'failed' && !expectSuccess);

    async function poll() {
      count += 1;
      let order: Order | undefined;
      let error: unknown;
      try {
        order = await getOrder(orderId, readCartId() ?? undefined);
      } catch (reason) {
        error = reason;
      }
      if (!active) return;

      const done = (order && isFinal(order)) || isPermanent(error);
      const gaveUp = !done && count >= MAX_ATTEMPTS;
      // A passing error does not erase the order already received.
      setResult((previous) => ({
        run,
        order: order ?? (previous?.run === run ? previous.order : undefined),
        error,
        gaveUp,
      }));
      // The next request is scheduled only after this one answered.
      if (!done && !gaveUp) timer = setTimeout(poll, POLL_INTERVAL_MS);
    }

    void poll();

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [orderId, expectSuccess, run]);

  const restart = useCallback(() => setAttempt((value) => value + 1), []);
  const current = result?.run === run ? result : undefined;
  const order = current?.order;

  return {
    order,
    error: current?.error,
    notFound: isPermanent(current?.error),
    gaveUp: current?.gaveUp ?? false,
    /** Still waiting for the final status. */
    waiting:
      !current?.gaveUp &&
      !isPermanent(current?.error) &&
      (!order || order.status === 'pending' || (order.status === 'failed' && expectSuccess)),
    restart,
  };
}
