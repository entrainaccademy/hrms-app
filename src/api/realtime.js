import { io } from 'socket.io-client';
import { API_BASE_URL } from '../config';
import { getToken } from './session';

// Realtime (Socket.IO) on the same server and JWT as the REST API. The server sends small "something changed"
// signals to this employee's private room only; the app then refetches through the normal REST calls.
export const REALTIME_URL = API_BASE_URL.replace(/\/api$/, '');
export const REALTIME_EVENTS = ['attendance:updated', 'leave:updated', 'notification:new'];

// Returns { close, ensureConnected }. `onEvent(name, payload)` gets every server event; `onReconnect()` fires on
// every connect AFTER the first one, so the caller can refetch whatever it missed while offline.
export function connectRealtime({ onEvent, onReconnect }) {
  let connectedOnce = false;
  const socket = io(REALTIME_URL, {
    transports: ['websocket', 'polling'],
    // Read the token on every (re)connect so a refreshed session is always used. It is sent in the handshake
    // `auth` payload, never in the URL.
    auth: (cb) => { getToken().then((token) => cb({ token: token || '' })).catch(() => cb({ token: '' })); },
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 15000, // the Render server can take a while to wake up
  });
  socket.on('connect', () => {
    if (connectedOnce) onReconnect();
    connectedOnce = true;
  });
  REALTIME_EVENTS.forEach((name) => socket.on(name, (payload) => onEvent(name, payload || {})));
  return {
    // Call when the app returns to the foreground: the OS may have dropped the socket while it was in the background.
    ensureConnected: () => { if (!socket.connected) socket.connect(); },
    close: () => { socket.removeAllListeners(); socket.close(); },
  };
}
