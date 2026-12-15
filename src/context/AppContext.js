import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { fetchMe, login as apiLogin, toUser } from '../api/auth';
import { setUnauthorizedHandler } from '../api/client';
import { fetchMyAttendance } from '../api/attendance';
import { fetchEnrollment } from '../api/face';
import { clearToken, getFlag, getToken, saveToken, setFlag } from '../api/session';
import { indexByDay, istDateKey, parseRecord, weeksOfMonth } from '../utils/attendance';
import { addDays, toISODate } from '../utils/date';
import { cancelLeaveRequest, createLeaveRequest, fetchLeaveRequests, fetchLeaveTypes } from '../api/leave';
import { parseLeave, summariseLeave } from '../utils/leave';
import { buildNotifications } from '../data/mock';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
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
  const [notifications, setNotifications] = useState(buildNotifications);
  const [prefs, setPrefs] = useState({ push: true, reminders: true, biometricLock: false });

  // --- Authentication (real API) ---
  const endSession = useCallback(async (notice = null) => {
    await clearToken();
    setUser(null);
    setAttMap({}); setAttLoaded(false); setAttError(null); setPunchDraft(null);
    setEnrollment({ state: 'unknown', note: null, submittedAt: null, reviewedAt: null }); setFaceRegisteredState(false);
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

  const markAllRead = useCallback(() => setNotifications((n) => n.map((x) => ({ ...x, read: true }))), []);
  const markRead = useCallback((id) => setNotifications((n) => n.map((x) => (x.id === id ? { ...x, read: true } : x))), []);
  const clearNotifications = useCallback(() => setNotifications([]), []);
  const restoreNotifications = useCallback(() => setNotifications(buildNotifications()), []);

  // Approved / pending days per leave type for this year, from the real requests (the API has no allowances)
  const leaveSummary = useMemo(() => summariseLeave(leaveTypes, leaves, new Date().getFullYear()), [leaveTypes, leaves]);

  const todayRecord = attMap[istDateKey(new Date())] || null;
  const today = useMemo(() => ({ checkIn: todayRecord?.checkIn || null, checkOut: todayRecord?.checkOut || null }), [todayRecord]);
  const attendanceStatus = today.checkOut ? 'checked_out' : today.checkIn ? 'checked_in' : 'not_checked_in';

  const value = {
    user, booting, authNotice, setAuthNotice, login, logout, faceRegistered, setFaceRegistered, enrollment, setEnrollment, refreshEnrollment,
    today, todayRecord, attendanceStatus, attMap, attLoading, attLoaded, attError, loadedWeeks, weekError, setWeekError, refreshAttendance, loadWeek, loadMonthWeeks, applyPunch, punchDraft, setPunchDraft,
    leaves, leaveTypes, leaveStatus, loadLeave, applyLeave, cancelLeave, leaveSummary,
    notifications, markAllRead, markRead, clearNotifications, restoreNotifications,
    unreadCount: notifications.filter((n) => !n.read).length,
    prefs, setPrefs,
  };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
};
