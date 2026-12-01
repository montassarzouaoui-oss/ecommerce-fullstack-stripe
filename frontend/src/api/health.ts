import type { Health } from '../types';
import { client } from './client';

/** One attempt, kept short: the caller retries while the server wakes up. */
export const HEALTH_TIMEOUT_MS = 8000;

export async function getHealth(): Promise<Health> {
  const { data } = await client.get<Health>('/health', {
    timeout: HEALTH_TIMEOUT_MS,
    // 503 is a real answer: the server runs but cannot reach its database.
    validateStatus: (status) => status === 200 || status === 503,
  });
  // Anything else (a hosting page, for example) is not the API yet.
  if (data?.status !== 'ok' && data?.status !== 'degraded') throw new Error('Not the API');
  return data;
}
