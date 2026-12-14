import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { fetchMe, login as apiLogin, toUser } from '../api/auth';
import { setUnauthorizedHandler } from '../api/client';
import { clearToken, getToken, saveToken } from '../api/session';
import { buildInitialLeaves, buildNotifications, mockUser, leaveTypes } from '../data/mock';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true); // restoring a saved session
  const [authNotice, setAuthNotice] = useState(null); // message shown on the login screen
  const [faceRegistered, setFaceRegistered] = useState(false);
  const [today, setToday] = useState({ checkIn: null, checkOut: null });
  const [leaves, setLeaves] = useState(buildInitialLeaves);
  const [notifications, setNotifications] = useState(buildNotifications);
  const [prefs, setPrefs] = useState({ push: true, reminders: true, biometricLock: false });
  // UI-demo only: forces the result of the NEXT simulated check. One-shot.
  const [nextOutcome, setNextOutcome] = useState('success'); // success | location_error | face_error

  // --- Authentication (real API) ---
  const endSession = useCallback(async (notice = null) => {
    await clearToken();
    setUser(null);
    setAuthNotice(notice);
  }, []);

  // Any 401 on an authenticated request ends the session.
  useEffect(() => {
    setUnauthorizedHandler(() => endSession('Your session has expired. Please sign in again.'));
    return () => setUnauthorizedHandler(null);
  }, [endSession]);

  // Restore a saved session on app start.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (await getToken()) {
          const { employee } = await fetchMe();
          if (alive) setUser(toUser(employee));
        }
      } catch (e) {
        // 401 is handled by the unauthorized handler; for network problems keep the token and show the login screen.
        if (alive && e.status !== 401) setAuthNotice(e.message);
      } finally {
        if (alive) setBooting(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  // Throws ApiError on failure so the login screen can show the message.
  const login = useCallback(async (email, password) => {
    const { token, employee } = await apiLogin(email.trim(), password);
    await saveToken(token);
    setAuthNotice(null);
    setUser(toUser(employee));
  }, []);
  const logout = useCallback(() => endSession(null), [endSession]);

  const outcomeRef = useRef(nextOutcome);
  outcomeRef.current = nextOutcome;
  // Stable. Returns true (once) if the forced outcome equals `kind`, then resets to 'success'.
  const consumeOutcome = useCallback((kind) => {
    if (outcomeRef.current !== kind) return false;
    outcomeRef.current = 'success';
    setNextOutcome('success');
    return true;
  }, []);

  const recordCheckIn = useCallback(() => {
    const now = new Date();
    setToday({ checkIn: now, checkOut: null });
    return now;
  }, []);
  const recordCheckOut = useCallback(() => {
    const now = new Date();
    setToday((t) => ({ ...t, checkOut: now }));
    return now;
  }, []);
  const resetToday = useCallback(() => setToday({ checkIn: null, checkOut: null }), []);

  const addLeave = useCallback((leave) => {
    const id = `L-${1043 + Math.floor(Math.random() * 900)}`;
    const item = { ...leave, id, status: 'pending', approver: mockUser.manager, remarks: null, appliedOn: new Date().toISOString().slice(0, 10) };
    setLeaves((l) => [item, ...l]);
    return item;
  }, []);
  const cancelLeave = useCallback((id) => setLeaves((l) => l.map((x) => (x.id === id ? { ...x, status: 'cancelled' } : x))), []);

  const markAllRead = useCallback(() => setNotifications((n) => n.map((x) => ({ ...x, read: true }))), []);
  const markRead = useCallback((id) => setNotifications((n) => n.map((x) => (x.id === id ? { ...x, read: true } : x))), []);
  const clearNotifications = useCallback(() => setNotifications([]), []);
  const restoreNotifications = useCallback(() => setNotifications(buildNotifications()), []);

  const balances = useMemo(
    () => leaveTypes.map((t) => {
      const pending = leaves.filter((l) => l.type === t.id && l.status === 'pending').reduce((s, l) => s + l.days, 0);
      return { ...t, pending, remaining: t.total - t.used - pending };
    }),
    [leaves],
  );

  const attendanceStatus = today.checkOut ? 'checked_out' : today.checkIn ? 'checked_in' : 'not_checked_in';

  const value = {
    user, booting, authNotice, setAuthNotice, login, logout, faceRegistered, setFaceRegistered,
    today, attendanceStatus, recordCheckIn, recordCheckOut, resetToday,
    leaves, addLeave, cancelLeave, balances,
    notifications, markAllRead, markRead, clearNotifications, restoreNotifications,
    unreadCount: notifications.filter((n) => !n.read).length,
    prefs, setPrefs, nextOutcome, setNextOutcome, consumeOutcome,
  };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
};
