import { AppState } from 'react-native';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { File, Paths } from 'expo-file-system';
import { fetchEmployee, toProfile } from '../api/employees';
import { fetchMe, login as apiLogin, toUser } from '../api/auth';
import { setUnauthorizedHandler } from '../api/client';
import { fetchMyAttendance } from '../api/attendance';
import { fetchEnrollment } from '../api/face';
import { clearToken, getFlag, getToken, saveToken, setFlag } from '../api/session';
import { indexByDay, istDateKey, parseRecord, weeksOfMonth } from '../utils/attendance';
import { addDays, parseISODate, toISODate } from '../utils/date';
import { cancelLeaveRequest, createLeaveRequest, fetchLeaveRequests, fetchLeaveTypes } from '../api/leave';
import { parseLeave, summariseLeave } from '../utils/leave';
import { dismissNotification, fetchNotifications, markAllNotificationsRead, markNotificationRead, toNotification } from '../api/notifications';
import { connectRealtime } from '../api/realtime';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [photoUri, setPhotoUri] = useState(null); // profile photo kept on this phone only
  const [profileStatus, setProfileStatus] = useState({ loading: false, error: null });
  const [booting, setBooting] = useState(true); // restoring a saved session
  const [authNotice, setAuthNotice] = useState(null); // message shown on the login screen
  // Face enrollment (server). state: unknown | unsupported (server has no face API) | none | pending | approved | rejected
  const [enrollment, setEnrollment] = useState({ state: 'unknown', note: null, submittedAt: null, reviewedAt: null });
  const [faceRegistered, setFaceRegisteredState] = useState(false); // selfie guide completed on this device
  // Attendance (real API): this month's records keyed by IST date, plus the in-progress check-in/out draft.
  const [attMap, setAttMap] = useState({});
  const [attLoading, setAttLoading] = useState(false);
  const [attLoaded, setAttLoaded] = useState(false);
  const [attError, setAttError] = useState(null);
  const [loadedWeeks, setLoadedWeeks] = useState({}); // Sunday-start week key -> true once fetched
  const [weekError, setWeekError] = useState(null);
  const loadedRef = useRef({});
  const inflight = useRef({});
  // A punch recorded while a list request is in flight must not be overwritten by that (older) response.
  const patchSeq = useRef(0);
  const patchedAt = useRef({}); // day key -> patchSeq value when applyPunch last changed it
  const todayKnown = useRef(false); // today's record already fetched (or punched): week requests can skip it
  const [punchDraft, setPunchDraft] = useState(null); // { mode, latitude, longitude, accuracy, workplace, distance, selfie }
  // Leave (real API): leave types, the employee's own requests, and the load status
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [leaveStatus, setLeaveStatus] = useState({ loading: false, loaded: false, error: null });
  const [notifications, setNotifications] = useState([]); // real list from GET /notifications
  const [notifStatus, setNotifStatus] = useState({ loading: false, loaded: false });
  const [snack, setSnack] = useState(null); // { id, message } simple black bottom message
  const showSnack = useCallback((message) => setSnack({ id: Date.now(), message }), []);
  const dismissSnack = useCallback(() => setSnack(null), []);
  const [liveToast, setLiveToast] = useState(null); // { id, message, tone } shown at the top for 3 s
  const seenToasts = useRef(new Set()); // notification keys already announced (no duplicate popups)
  const [prefs, setPrefs] = useState({ push: true, reminders: true, biometricLock: false });
  const [lockReady, setLockReady] = useState(false); // saved App lock setting has been read
  useEffect(() => {
    let alive = true;
    getFlag('mireva_app_lock').then((v) => { if (alive) { setPrefs((p) => ({ ...p, biometricLock: v })); setLockReady(true); } });
    return () => { alive = false; };
  }, []);
  const setAppLock = useCallback((v) => { setPrefs((p) => ({ ...p, biometricLock: v })); setFlag('mireva_app_lock', v); }, []);

  // --- Authentication (real API) ---
  const endSession = useCallback(async (notice = null) => {
    await clearToken();
    setUser(null); setProfile(null); setPhotoUri(null); setProfileStatus({ loading: false, error: null });
    setAttMap({}); setAttLoaded(false); setAttError(null); setPunchDraft(null);
    setEnrollment({ state: 'unknown', note: null, submittedAt: null, reviewedAt: null }); setFaceRegisteredState(false);
    setNotifications([]); setNotifStatus({ loading: false, loaded: false }); setLiveToast(null); seenToasts.current = new Set();
    setLeaveTypes([]); setLeaves([]); setLeaveStatus({ loading: false, loaded: false, error: null });
    setLoadedWeeks({}); setWeekError(null); loadedRef.current = {}; inflight.current = {}; patchedAt.current = {}; todayKnown.current = false;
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

  // --- Attendance (real API) ---
  // The list endpoint embeds each record's selfie images (~0.9 MB per record), so we never request a whole
  // month at once and we keep only the light fields (see parseRecord).

  // Today only: the single small request Home needs for its status card.
  const refreshAttendance = useCallback(async () => {
    setAttLoading(true);
    setAttError(null);
    try {
      const todayKey = istDateKey(new Date());
      const startedAt = patchSeq.current;
      const list = await fetchMyAttendance({ from: todayKey, to: todayKey });
      const days = indexByDay(list);
      setAttMap((m) => {
        if ((patchedAt.current[todayKey] || 0) > startedAt) return m; // punched meanwhile: keep the newer local record
        const n = { ...m };
        delete n[todayKey];
        return { ...n, ...days };
      });
      todayKnown.current = true;
      setAttLoaded(true);
    } catch (e) {
      setAttError(e.message);
    } finally {
      setAttLoading(false);
    }
  }, []);

  // One Sunday-start week per request; cached and de-duplicated. Resolves true when the week is available.
  const loadWeek = useCallback((weekStartDate, { force = false } = {}) => {
    const key = toISODate(weekStartDate);
    if (!force && loadedRef.current[key]) return Promise.resolve(true);
    if (inflight.current[key]) return inflight.current[key];
    const p = (async () => {
      const startedAt = patchSeq.current;
      // Today's record is already known (and carries ~0.9 MB of selfies), so don't download it again.
      const todayKey = istDateKey(new Date());
      let lastDay = toISODate(addDays(weekStartDate, 6));
      if (todayKnown.current && lastDay >= todayKey) lastDay = toISODate(addDays(new Date(todayKey + 'T00:00:00'), -1));
      const list = key <= lastDay ? await fetchMyAttendance({ from: key, to: lastDay }) : [];
      const days = indexByDay(list);
      setAttMap((m) => {
        const n = { ...m };
        for (let i = 0; i < 7; i += 1) {
          const dk = toISODate(addDays(weekStartDate, i));
          if (dk > lastDay) continue; // not covered by this request (today): leave as is
          if ((patchedAt.current[dk] || 0) > startedAt) { delete days[dk]; continue; } // keep newer local punch
          delete n[dk];
        }
        return { ...n, ...days };
      });
      loadedRef.current[key] = true;
      setLoadedWeeks((w) => ({ ...w, [key]: true }));
      setWeekError(null);
      return true;
    })().finally(() => { delete inflight.current[key]; });
    inflight.current[key] = p;
    return p;
  }, []);

  // Loads the weeks of a month one after another (newest first), skipping cached weeks.
  // Pass a { cancelled } token to stop early (screen left / month changed). Stops at the first failure.
  const loadMonthWeeks = useCallback(async (monthDate, token = { cancelled: false }) => {
    for (const w of weeksOfMonth(monthDate)) {
      if (token.cancelled) return;
      try {
        await loadWeek(w);
      } catch (e) {
        if (!token.cancelled) setWeekError(e.message);
        return;
      }
    }
  }, [loadWeek]);

  // Load today's attendance once signed in.
  useEffect(() => {
    if (!user) return undefined;
    const t = setTimeout(refreshAttendance, 0);
    return () => clearTimeout(t);
  }, [user, refreshAttendance]);

  // Called with the API's attendance object after a successful check-in / check-out. No refetch needed.
  const applyPunch = useCallback((apiRecord) => {
    const p = parseRecord(apiRecord);
    patchSeq.current += 1;
    patchedAt.current[p.key] = patchSeq.current;
    todayKnown.current = true;
    setAttMap((m) => ({ ...m, [p.key]: p }));
    return p;
  }, []);

  const refreshEnrollment = useCallback(async () => {
    try {
      const e = await fetchEnrollment();
      setEnrollment(e
        ? { state: e.status || 'pending', note: e.reviewNote || null, submittedAt: e.submittedAt || null, reviewedAt: e.reviewedAt || null }
        : { state: 'none', note: null, submittedAt: null, reviewedAt: null });
    } catch (err) {
      if (err.status === 404) setEnrollment({ state: 'unsupported', note: null, submittedAt: null, reviewedAt: null });
      // other failures (offline, 5xx): keep what we knew; the server still decides at check-in
    }
  }, []);
  useEffect(() => {
    if (!user) return undefined;
    const t = setTimeout(refreshEnrollment, 0);
    return () => clearTimeout(t);
  }, [user, refreshEnrollment]);

  // Profile details (phone, department, joining date) from GET /employees/{id}
  const userKey = user?._id;
  const loadProfile = useCallback(async () => {
    if (!userKey) return;
    setProfileStatus({ loading: true, error: null });
    try {
      const { employee } = await fetchEmployee(userKey);
      setProfile(toProfile(employee));
      setProfileStatus({ loading: false, error: null });
    } catch (e) {
      setProfileStatus({ loading: false, error: e.message });
    }
  }, [userKey]);
  useEffect(() => {
    if (!userKey) return undefined;
    const t = setTimeout(loadProfile, 0);
    return () => clearTimeout(t);
  }, [userKey, loadProfile]);

  // Profile photo: saved in the app's private storage on this phone (the HRMS has no photo upload for staff).
  const photoFile = useCallback(() => new File(Paths.document, `profile-photo-${userKey}.jpg`), [userKey]);
  useEffect(() => {
    if (!userKey) return undefined;
    let alive = true;
    const t = setTimeout(() => {
      try { const f = photoFile(); if (alive && f.exists) setPhotoUri(`${f.uri}?v=${Date.now()}`); } catch { /* no saved photo */ }
    }, 0);
    return () => { alive = false; clearTimeout(t); };
  }, [userKey, photoFile]);
  const saveProfilePhoto = useCallback(async (sourceUri) => {
    const dest = photoFile();
    if (dest.exists) dest.delete();
    await new File(sourceUri).copy(dest);
    setPhotoUri(`${dest.uri}?v=${Date.now()}`);
  }, [photoFile]);
  const removeProfilePhoto = useCallback(() => {
    try { const f = photoFile(); if (f.exists) f.delete(); } catch { /* ignore */ }
    setPhotoUri(null);
  }, [photoFile]);

  // Selfie guide flag is remembered per employee on this device.
  useEffect(() => {
    let alive = true;
    if (user) getFlag(`mireva_selfie_guide_${user._id}`).then((v) => { if (alive) setFaceRegisteredState(v); });
    return () => { alive = false; };
  }, [user]);
  const setFaceRegistered = useCallback((v) => {
    setFaceRegisteredState(v);
    if (user) setFlag(`mireva_selfie_guide_${user._id}`, v);
  }, [user]);

  const loadLeave = useCallback(async () => {
    setLeaveStatus((s) => ({ ...s, loading: true, error: null }));
    try {
      const [types, reqs] = await Promise.all([fetchLeaveTypes(), fetchLeaveRequests()]);
      setLeaveTypes(types);
      setLeaves(reqs.map((r) => parseLeave(r, types)));
      setLeaveStatus({ loading: false, loaded: true, error: null });
    } catch (e) {
      setLeaveStatus((s) => ({ ...s, loading: false, error: e.message }));
    }
  }, []);
  useEffect(() => {
    if (!user) return undefined;
    const t = setTimeout(loadLeave, 0);
    return () => clearTimeout(t);
  }, [user, loadLeave]);

  // Sends the request to the HRMS and returns the saved request. Throws the server's message on 400 / 409 etc.
  const applyLeave = useCallback(async (payload) => {
    const saved = await createLeaveRequest(payload);
    const item = parseLeave(saved, leaveTypes);
    setLeaves((l) => [item, ...l.filter((x) => x.id !== item.id)]);
    return item;
  }, [leaveTypes]);
  const cancelLeave = useCallback(async (id) => {
    await cancelLeaveRequest(id);
    setLeaves((l) => l.map((x) => (x.id === id ? { ...x, status: 'cancelled' } : x)));
  }, []);

  const loadNotifications = useCallback(async () => {
    setNotifStatus((s) => ({ ...s, loading: true }));
    try {
      const list = await fetchNotifications();
      setNotifications(list.map(toNotification));
    } catch { /* keep what we have; the next event or foreground refetch retries */ }
    setNotifStatus({ loading: false, loaded: true });
  }, []);
  useEffect(() => {
    if (!user) return undefined;
    const t = setTimeout(loadNotifications, 0);
    return () => clearTimeout(t);
  }, [user, loadNotifications]);

  // --- Realtime (Socket.IO): HR actions show up here without a manual refresh ---
  // Handlers live in a ref so the socket is created once per sign-in, not on every render.
  const live = useRef({});
  useEffect(() => {
    live.current = {
      refreshAttendance, loadLeave, loadWeek, loadNotifications,
      isWeekLoaded: (key) => !!loadedRef.current[key],
      announce: (p) => {
        // Contract payload is { title, body, data }; older flat fields (key, status, message, at) are still accepted.
        const d = (p.data && typeof p.data === 'object') ? p.data : {};
        const title = p.title || d.title || '';
        const text = `${title} ${p.body || ''} ${p.message || ''}`;
        const status = p.status || d.status || (/reject|declin/i.test(text) ? 'rejected' : /approv/i.test(text) ? 'approved' : '');
        const id = String(p.key || d.key || d.id || d.notificationId || `${p.at || d.at || ''}-${title}-${p.body || ''}`);
        if (seenToasts.current.has(id)) return; // duplicate delivery (e.g. after a reconnect)
        seenToasts.current.add(id);
        const message = p.message || (title && p.body ? `${title}: ${p.body}` : title || p.body) || 'New notification';
        setLiveToast({ id, tone: status === 'rejected' ? 'error' : status === 'approved' ? 'success' : 'info', message });
      },
    };
  });
  useEffect(() => {
    if (!userKey) return undefined;
    let lastSync = Date.now();
    const resync = () => { lastSync = Date.now(); live.current.refreshAttendance(); live.current.loadLeave(); live.current.loadNotifications(); };
    const rt = connectRealtime({
      onReconnect: resync, // anything that happened while the socket was down
      onEvent: (name, p) => {
        const h = live.current;
        if (name === 'attendance:updated') {
          h.refreshAttendance();
          const d = /^\d{4}-\d{2}-\d{2}$/.test(String(p.date)) ? parseISODate(p.date) : null;
          if (d) { const ws = addDays(d, -d.getDay()); if (h.isWeekLoaded(toISODate(ws))) h.loadWeek(ws, { force: true }).catch(() => {}); }
        } else if (name === 'leave:updated') {
          h.loadLeave();
        } else if (name === 'notification:new') {
          h.announce(p); // top popup (3 s), once per notification
          h.loadNotifications(); // real list + unread count from the server
        }
      },
    });
    // Back from the background: make sure the socket is up and catch up (at most every 5 s).
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') return;
      rt.ensureConnected();
      if (Date.now() - lastSync > 5000) resync();
    });
    return () => { sub.remove(); rt.close(); };
  }, [userKey]);

  // Optimistic UI, saved on the server (read state is per employee); a failed save is corrected by the next reload.
  const dismissLiveToast = useCallback(() => setLiveToast(null), []);
  const markAllRead = useCallback(() => { setNotifications((n) => n.map((x) => ({ ...x, read: true }))); markAllNotificationsRead().catch(() => loadNotifications()); }, [loadNotifications]);
  const markRead = useCallback((id) => { setNotifications((n) => n.map((x) => (x.id === id ? { ...x, read: true } : x))); markNotificationRead(id).catch(() => loadNotifications()); }, [loadNotifications]);
  const clearNotifications = useCallback(() => {
    const keys = notifications.map((x) => x.id);
    setNotifications([]);
    Promise.all(keys.map((k) => dismissNotification(k))).catch(() => loadNotifications());
  }, [notifications, loadNotifications]);

  // Approved / pending days per leave type for this year, from the real requests (the API has no allowances)
  const leaveSummary = useMemo(() => summariseLeave(leaveTypes, leaves, new Date().getFullYear()), [leaveTypes, leaves]);

  const todayRecord = attMap[istDateKey(new Date())] || null;
  const today = useMemo(() => ({ checkIn: todayRecord?.checkIn || null, checkOut: todayRecord?.checkOut || null }), [todayRecord]);
  const attendanceStatus = today.checkOut ? 'checked_out' : today.checkIn ? 'checked_in' : 'not_checked_in';

  const fullUser = useMemo(() => (user ? { ...user, ...(profile || {}) } : user), [user, profile]);

  const value = {
    user: fullUser, photoUri, saveProfilePhoto, removeProfilePhoto, profileStatus, loadProfile, booting, authNotice, setAuthNotice, login, logout, faceRegistered, setFaceRegistered, enrollment, setEnrollment, refreshEnrollment,
    today, todayRecord, attendanceStatus, attMap, attLoading, attLoaded, attError, loadedWeeks, weekError, setWeekError, refreshAttendance, loadWeek, loadMonthWeeks, applyPunch, punchDraft, setPunchDraft,
    leaves, leaveTypes, leaveStatus, loadLeave, applyLeave, cancelLeave, leaveSummary,
    snack, showSnack, dismissSnack, notifications, notifStatus, liveToast, dismissLiveToast, markAllRead, markRead, clearNotifications, loadNotifications,
    unreadCount: notifications.filter((n) => !n.read).length,
    prefs, setPrefs, lockReady, setAppLock,
  };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
};
