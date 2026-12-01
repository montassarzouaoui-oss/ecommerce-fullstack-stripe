import { act, fireEvent, render, screen } from '@testing-library/react';
import { ApiError } from '../src/api/errors';
import * as healthApi from '../src/api/health';
import ServerStatus, { READY_MESSAGE_MS } from '../src/components/ServerStatus';
import { useApiData } from '../src/hooks/useApiData';
import { GIVE_UP_AFTER_MS, SLEEPS_AFTER_MS } from '../src/hooks/useServerStatus';
import type { Health } from '../src/types';
import { formatDuration } from '../src/utils/format';
import { reportRequest, reportServerReady } from '../src/utils/serverActivity';
import { DEFAULT_WAKE_SECONDS, estimatedWakeSeconds, saveWakeTime } from '../src/utils/wakeTimes';

const getHealth = jest.mocked(healthApi.getHealth);

const healthy: Health = { status: 'ok', database: 'connected', uptime: 125, version: 'abc1234' };
const noAnswer = () => Promise.reject(new ApiError('NETWORK_ERROR'));

/** Lets time pass, with the answers that arrive meanwhile. */
const pass = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  jest.useFakeTimers();
  getHealth.mockReset();
});

afterEach(() => jest.useRealTimers());

describe('server status widget', () => {
  it('stays small when the server answers, and gives the details on request', async () => {
    getHealth.mockResolvedValue(healthy);
    render(<ServerStatus />);
    await pass(0);

    expect(screen.queryByText('abc1234')).not.toBeInTheDocument();
    click('Serveur en ligne');

    expect(screen.getByText('abc1234')).toBeInTheDocument();
    expect(screen.getByText('connectée')).toBeInTheDocument();
    expect(screen.getByText('2 min 05 s')).toBeInTheDocument();
  });

  it('does not keep pinging a server that answered', async () => {
    getHealth.mockResolvedValue(healthy);
    render(<ServerStatus />);

    // The first answer is shown before the quiet period starts.
    await pass(0);
    await pass(SLEEPS_AFTER_MS * 2);

    expect(getHealth).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /probablement en veille/ })).toBeInTheDocument();
  });

  it('shows the wait while the server wakes up, then says it is ready', async () => {
    getHealth.mockImplementation(noAnswer);
    const ready = jest.fn();
    window.addEventListener('server:ready', ready);
    render(<ServerStatus />);
    await pass(20_000);

    expect(screen.getByText('Attente : 20 s')).toBeInTheDocument();
    expect(screen.getByText('Encore environ 30 s')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '40');

    getHealth.mockResolvedValue(healthy);
    await pass(4000);

    expect(screen.getByText('Serveur prêt')).toBeInTheDocument();
    expect(screen.getByText(/Réveillé en 2\d s/)).toBeInTheDocument();
    expect(ready).toHaveBeenCalledTimes(1);
    expect(estimatedWakeSeconds()).toBeLessThan(DEFAULT_WAKE_SECONDS);

    await pass(READY_MESSAGE_MS);
    expect(screen.queryByText('Serveur prêt')).not.toBeInTheDocument();
    window.removeEventListener('server:ready', ready);
  });

  it('says when the wait is longer than usual, without ever filling the bar', async () => {
    getHealth.mockImplementation(noAnswer);
    render(<ServerStatus />);

    await pass(90_000);

    expect(screen.getByText('Plus long que d’habitude…')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '95');
  });

  it('can be closed during the wait', async () => {
    getHealth.mockImplementation(noAnswer);
    render(<ServerStatus />);
    await pass(5000);

    click('Réduire');
    await pass(5000);

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /se réveille/ })).toBeInTheDocument();
  });

  it('gives up after a long silence and can try again', async () => {
    getHealth.mockImplementation(noAnswer);
    render(<ServerStatus />);
    await pass(GIVE_UP_AFTER_MS + 5000);
    const calls = getHealth.mock.calls.length;

    await pass(30_000);
    expect(getHealth).toHaveBeenCalledTimes(calls);

    getHealth.mockResolvedValue(healthy);
    click('Réveiller le serveur');
    await pass(0);

    expect(screen.getByRole('button', { name: 'Serveur en ligne' })).toBeInTheDocument();
  });

  it('reports a database it cannot reach', async () => {
    getHealth.mockResolvedValue({ ...healthy, status: 'degraded', database: 'disconnected' });
    render(<ServerStatus />);
    await pass(0);

    expect(screen.getByText(/pas sa base de données/)).toBeInTheDocument();
  });

  it('checks again when a request leaves for a sleeping server', async () => {
    getHealth.mockResolvedValue(healthy);
    render(<ServerStatus />);
    await pass(0);
    await pass(SLEEPS_AFTER_MS + 30_000);

    act(() => reportRequest());
    await pass(0);

    expect(getHealth).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: 'Serveur en ligne' })).toBeInTheDocument();
  });
});

describe('recovery after a wake-up', () => {
  function Page({ load }: { load: () => Promise<string> }) {
    const { data } = useApiData('page', load);
    return <p>{data ?? 'rien'}</p>;
  }

  it('sends a failed request again once the server is ready', async () => {
    const load = jest.fn<Promise<string>, []>().mockImplementationOnce(noAnswer);
    load.mockResolvedValue('contenu');
    render(<Page load={load} />);
    await pass(0);

    act(() => reportServerReady());
    await pass(0);

    expect(screen.getByText('contenu')).toBeInTheDocument();
  });

  it('leaves successful requests and refusals alone', async () => {
    const load = jest.fn(() => Promise.reject(new ApiError('NOT_FOUND', 404)));
    render(<Page load={load} />);
    await pass(0);

    act(() => reportServerReady());
    await pass(0);

    expect(load).toHaveBeenCalledTimes(1);
  });
});

describe('wake-up estimate', () => {
  it('uses the median of the recent waits', () => {
    expect(estimatedWakeSeconds()).toBe(DEFAULT_WAKE_SECONDS);
    [40, 120, 45, 3].forEach(saveWakeTime);

    // 3 s was only a slow network: it is not kept.
    expect(estimatedWakeSeconds()).toBe(45);
  });

  it('writes durations the way people read them', () => {
    expect([7, 65, 3720].map(formatDuration)).toEqual(['7 s', '1 min 05 s', '1 h 02 min']);
  });
});
