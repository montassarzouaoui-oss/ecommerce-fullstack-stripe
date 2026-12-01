import { useCallback, useEffect, useRef, useState } from 'react';
import { getHealth } from '../api/health';
import type { Health } from '../types';
import { onContact, onRequest, reportServerReady } from '../utils/serverActivity';
import { estimatedWakeSeconds, saveWakeTime } from '../utils/wakeTimes';

export type ServerPhase = 'checking' | 'waking' | 'online' | 'degraded' | 'offline' | 'asleep';

/** Without an answer after this delay, the server is considered asleep and waking up. */
export const SLOW_AFTER_MS = 3000;
export const RETRY_EVERY_MS = 3000;
/** After this long, waiting is pointless: the visitor is told and can try again. */
export const GIVE_UP_AFTER_MS = 150_000;
/** Render stops a free instance after 15 minutes without a request. */
export const SLEEPS_AFTER_MS = 15 * 60_000;

/**
 * Follows the API: asks until it answers, then stays silent. It never pings in the
 * background, which would keep the free instance awake for nothing.
 */
export function useServerStatus() {
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<ServerPhase>('checking');
  const [health, setHealth] = useState<Health>();
  const [elapsed, setElapsed] = useState(0);
  const [estimate, setEstimate] = useState(estimatedWakeSeconds);
  const [wokeIn, setWokeIn] = useState<number>();
  const phaseRef = useRef(phase);
  const lastContact = useRef(0);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const check = useCallback(() => {
    // Updated at once, so that several requests do not start several checks.
    phaseRef.current = 'checking';
    setPhase('checking');
    setElapsed(0);
    setWokeIn(undefined);
    setEstimate(estimatedWakeSeconds());
    setAttempt((count) => count + 1);
  }, []);

  // Asks until the server answers.
  useEffect(() => {
    let active = true;
    let retry: number | undefined;
    let waited = false;
    const start = Date.now();
    const seconds = () => Math.round((Date.now() - start) / 1000);

    const showWaiting = () => {
      waited = true;
      setPhase((current) => (current === 'degraded' ? current : 'waking'));
    };
    const slow = window.setTimeout(showWaiting, SLOW_AFTER_MS);
    const clock = window.setInterval(() => setElapsed(seconds()), 1000);
    const stop = () => {
      window.clearTimeout(slow);
      window.clearInterval(clock);
    };

    const again = () => {
      if (Date.now() - start >= GIVE_UP_AFTER_MS) {
        stop();
        setPhase('offline');
      } else {
        retry = window.setTimeout(ask, RETRY_EVERY_MS);
      }
    };

    async function ask() {
      try {
        const answer = await getHealth();
        if (!active) return;
        setHealth(answer);
        lastContact.current = Date.now();

        if (answer.status !== 'ok') {
          waited = true;
          setPhase('degraded');
          again();
          return;
        }

        stop();
        setPhase('online');
        if (waited) {
          saveWakeTime(seconds());
          setWokeIn(seconds());
          reportServerReady();
        }
      } catch {
        if (!active) return;
        showWaiting();
        again();
      }
    }

    ask();

    return () => {
      active = false;
      stop();
      window.clearTimeout(retry);
    };
  }, [attempt]);

  // Any answer to the application proves the server is awake.
  useEffect(
    () =>
      onContact(() => {
        lastContact.current = Date.now();
        if (phaseRef.current === 'asleep') check();
      }),
    [check],
  );

  // A request to a server that is probably asleep: show the wait.
  useEffect(
    () =>
      onRequest(() => {
        if (phaseRef.current === 'asleep') check();
      }),
    [check],
  );

  // Notices when the server has probably gone back to sleep.
  useEffect(() => {
    if (phase !== 'online') return;

    const timer = window.setInterval(() => {
      if (Date.now() - lastContact.current >= SLEEPS_AFTER_MS) setPhase('asleep');
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [phase]);

  // Coming back to the tab after a long pause wakes the server before it is needed.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      const quiet = Date.now() - lastContact.current >= SLEEPS_AFTER_MS;
      if (quiet && ['online', 'asleep'].includes(phaseRef.current)) check();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [check]);

  return { phase, health, elapsed, estimate, wokeIn, check };
}
