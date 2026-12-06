import { io } from 'socket.io-client';
import { getAccessToken, isApiAuthEnabled } from './api';

let socketInstance = null;

function resolveSocketBaseUrl() {
  const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api/v1').trim();
  if (apiBase.startsWith('http://') || apiBase.startsWith('https://')) {
    return apiBase.replace(/\/api\/v1\/?$/i, '');
  }
  return window.location.origin;
}

export function getSocketClient() {
  if (!isApiAuthEnabled()) return null;
  const token = getAccessToken();
  if (!token) return null;

  if (socketInstance) {
    if (!socketInstance.connected) {
      socketInstance.auth = { token };
      socketInstance.connect();
    }
    return socketInstance;
  }

  socketInstance = io(resolveSocketBaseUrl(), {
    auth: { token },
    withCredentials: true,
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
  });

  socketInstance.on('connect_error', () => {
    // Non-fatal: REST polling/fetching continues to work if WebSocket is unavailable
  });

  return socketInstance;
}

export function disconnectSocketClient() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
