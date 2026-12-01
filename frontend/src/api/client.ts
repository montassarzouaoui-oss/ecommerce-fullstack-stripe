import axios from 'axios';
import { env } from '../utils/env';
import { reportContact, reportRequest } from '../utils/serverActivity';
import { forgetToken, readToken, SESSION_EXPIRED } from '../utils/session';
import { toApiError } from './errors';

export const client = axios.create({
  baseURL: env.apiUrl,
  // Generous: a free Render instance can take close to a minute to wake up.
  timeout: 60_000,
});

// Signed-in users send their token with every request.
client.interceptors.request.use((config) => {
  const token = readToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  reportRequest();
  return config;
});

// Every failed request becomes an ApiError with a readable message.
client.interceptors.response.use(
  (response) => {
    reportContact();
    return response;
  },
  (error: unknown) => {
    const apiError = toApiError(error);
    if (apiError.code === 'INVALID_TOKEN') {
      forgetToken();
      window.dispatchEvent(new Event(SESSION_EXPIRED));
    }
    return Promise.reject(apiError);
  },
);
