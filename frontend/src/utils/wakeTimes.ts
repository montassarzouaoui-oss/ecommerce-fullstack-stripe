// How long the server took to wake up on this device, to estimate the next wait.

const KEY = 'wakeTimes';
const KEPT = 5;
/** Used until a wake-up has been measured: a free Render instance needs about this long. */
export const DEFAULT_WAKE_SECONDS = 50;
/** Shorter waits are a slow network rather than a sleeping server. */
export const COLD_START_SECONDS = 10;

function readWakeTimes(): number[] {
  try {
    const times: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(times) ? times.filter((time) => typeof time === 'number') : [];
  } catch {
    return [];
  }
}

export function saveWakeTime(seconds: number): void {
  if (seconds < COLD_START_SECONDS) return;
  try {
    localStorage.setItem(KEY, JSON.stringify([...readWakeTimes(), seconds].slice(-KEPT)));
  } catch {
    // Private browsing: the default estimate is used.
  }
}

/** The median of the last measures: one unusual wait does not distort it. */
export function estimatedWakeSeconds(): number {
  const times = readWakeTimes().sort((a, b) => a - b);
  return times.length ? times[Math.floor(times.length / 2)] : DEFAULT_WAKE_SECONDS;
}
