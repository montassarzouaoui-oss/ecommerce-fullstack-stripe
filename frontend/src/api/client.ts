import axios from 'axios';
import { env } from '../utils/env';
import { toApiError } from './errors';

export const client = axios.create({
  baseURL: env.apiUrl,
  // Generous: a free Render instance can take close to a minute to wake up.
  timeout: 60_000,
});

// Every failed request becomes an ApiError with a readable message.
client.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(toApiError(error)),
);
