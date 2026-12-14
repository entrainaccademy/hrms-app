import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '../config';
import { getToken } from './session';

export class ApiError extends Error {
  constructor(message, { status = 0, code = null, data = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code; // 'network' | 'timeout' | 'no_token' | null
    this.data = data;
  }
}

// AppContext registers this so any 401 on an authenticated call ends the session.
let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

const defaultMessage = (status) => {
  if (status === 401) return 'Your session has expired. Please sign in again.';
  if (status === 403) return "You don't have permission to do that.";
  if (status === 404) return 'The requested item was not found.';
  if (status >= 500) return 'The server ran into a problem. Please try again shortly.';
  return 'Something went wrong. Please try again.';
};

export async function request(path, { method = 'GET', body, query, auth = true, timeout = REQUEST_TIMEOUT_MS } = {}) {
  let token = null;
  if (auth) {
    token = await getToken();
    if (!token) {
      if (onUnauthorized) onUnauthorized();
      throw new ApiError('Your session has expired. Please sign in again.', { status: 401, code: 'no_token' });
    }
  }

  let url = `${API_BASE_URL}${path}`;
  if (query) {
    const qs = Object.entries(query)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&');
    if (qs) url += `?${qs}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  let res;
  try {
    res = await fetch(url, {
      method,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    if (e && e.name === 'AbortError') {
      throw new ApiError('The server is taking too long to respond. Please try again.', { code: 'timeout' });
    }
    throw new ApiError("Can't reach the server. Check your internet connection and try again.", { code: 'network' });
  } finally {
    clearTimeout(timer);
  }

  let data = null;
  try {
    const text = await res.text();
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    if (res.status === 401 && auth && onUnauthorized) onUnauthorized();
    throw new ApiError((data && data.message) || defaultMessage(res.status), { status: res.status, data });
  }
  return data;
}
