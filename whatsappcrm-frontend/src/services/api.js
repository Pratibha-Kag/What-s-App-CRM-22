/**
 * Frontend API Service Layer.
 * Supports live Express + PostgreSQL backend via fetch + HttpOnly refresh cookie,
 * while preserving fallback exports for modules not yet migrated.
 */
import { mockLeads, mockUsers, mockConversations, mockDailyReports } from '../mock/mockData';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/+$/, '');

export const isApiAuthEnabled = () => import.meta.env.VITE_USE_API_AUTH === 'true';

let inMemoryAccessToken = null;
let refreshPromise = null;

export const getAccessToken = () => inMemoryAccessToken;
export const setAccessToken = (token) => {
  inMemoryAccessToken = token || null;
};
export const clearAccessToken = () => {
  inMemoryAccessToken = null;
};

async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    })
      .then(async (res) => {
        if (!res.ok) {
          clearAccessToken();
          return null;
        }
        const payload = await res.json();
        const nextToken = payload?.data?.accessToken || null;
        setAccessToken(nextToken);
        return nextToken;
      })
      .catch(() => {
        clearAccessToken();
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function request(method, url, body, options = {}) {
  const normalizedUrl = url.startsWith('/') ? url : `/${url}`;
  const isAuthEndpoint =
    normalizedUrl.startsWith('/auth/login') ||
    normalizedUrl.startsWith('/auth/refresh') ||
    normalizedUrl.startsWith('/auth/logout');

  const headers = {
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };

  if (inMemoryAccessToken && !headers.Authorization) {
    headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }

  const response = await fetch(`${API_BASE_URL}${normalizedUrl}`, {
    method,
    credentials: 'include',
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  if (response.status === 401 && !isAuthEndpoint && !options._retried) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return request(method, normalizedUrl, body, { ...options, _retried: true });
    }
  }

  const payload = await response.json().catch(() => ({
    success: false,
    error: { code: 'INVALID_RESPONSE', message: 'Unexpected server response' },
  }));

  if (!response.ok || payload?.success === false) {
    const err = new Error(payload?.error?.message || `Request failed with status ${response.status}`);
    err.status = response.status;
    err.code = payload?.error?.code;
    err.details = payload?.error?.details;
    throw err;
  }

  return payload;
}

export const apiRequest = (url, options = {}) => {
  const { method = 'GET', body, ...rest } = options;
  return request(method, url, body, rest);
};

const api = {
  get: async (url, options) => {
    if (!isApiAuthEnabled() && typeof url === 'string') {
      if (url.startsWith('/leads')) return { success: true, data: mockLeads };
      if (url.startsWith('/users')) return { success: true, data: mockUsers };
      if (url.startsWith('/messages/conversations')) return { success: true, data: mockConversations };
      if (url.startsWith('/reports/daily')) return { success: true, data: { data: mockDailyReports } };
      return { success: true, data: [] };
    }
    return request('GET', url, undefined, options);
  },
  post: async (url, data, options) => {
    if (!isApiAuthEnabled()) return { success: true, data: data || {} };
    return request('POST', url, data, options);
  },
  put: async (url, data, options) => {
    if (!isApiAuthEnabled()) return { success: true, data: data || {} };
    return request('PUT', url, data, options);
  },
  patch: async (url, data, options) => {
    if (!isApiAuthEnabled()) return { success: true, data: data || {} };
    return request('PATCH', url, data, options);
  },
  delete: async (url, options) => {
    if (!isApiAuthEnabled()) return { success: true, data: {} };
    return request('DELETE', url, undefined, options);
  },
  interceptors: {
    request: { use: () => {} },
    response: { use: () => {} },
  },
};

export const socket = {
  connected: false,
  on: () => {},
  off: () => {},
  emit: () => {},
  connect: () => {},
  disconnect: () => {},
};

export const connectSocket = () => {};
export const disconnectSocket = () => {};
export const subscribeToRoom = () => {};
export const unsubscribeFromRoom = () => {};

export default api;
