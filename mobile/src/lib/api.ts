/** Requests to the HyperMarket server. */
import { Platform } from 'react-native';

export const isWeb = Platform.OS === 'web'; // only the local preview; it signs in with the dev-login cookie
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || (isWeb ? 'http://localhost:8000' : '')).replace(/\/+$/, '');
const TIMEOUT = 15_000;

/** status 0 means the server could not be reached. */
export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

let token: string | null = null;
let signedOut = () => {};

export const setToken = (t: string | null) => { token = t; };
export const hasToken = () => token !== null;
export const onSignedOut = (cb: () => void) => { signedOut = cb; };

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const sentToken = token;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT);
  let res: Response;
  let text: string;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method,
      signal: abort.signal,
      credentials: isWeb ? 'include' : 'omit',
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(sentToken && { Authorization: `Bearer ${sentToken}` }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    text = await res.text();
  } catch {
    throw new ApiError(0, 'no connection');
  } finally {
    clearTimeout(timer);
  }

  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ApiError(res.status, 'unexpected answer'); // a Wi-Fi login page or a proxy, not our server
  }
  if (res.ok) return data as T;

  const detail = (data as { detail?: unknown } | null)?.detail;
  // Only our server's own words end the session: a shop's Wi-Fi must never empty the wallet.
  const refused = (res.status === 401 && detail === 'not signed in') || (res.status === 403 && detail === 'not allowed');
  if (refused && sentToken === token) signedOut();
  throw new ApiError(res.status, typeof detail === 'string' ? detail : `error ${res.status}`);
}

export const api = {
  get: <T,>(path: string) => request<T>('GET', path),
  post: <T,>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  patch: <T,>(path: string, body: unknown) => request<T>('PATCH', path, body),
  del: <T,>(path: string) => request<T>('DELETE', path),
};
