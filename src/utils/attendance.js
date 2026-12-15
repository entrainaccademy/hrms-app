import { minutesBetween, parseISODate, startOfDay, toISODate } from './date';

// The backend keeps one attendance record per employee per calendar day in Asia/Kolkata.
const IST_OFFSET_MS = 330 * 60 * 1000;
export const istDateKey = (d) => new Date(new Date(d).getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);

export const statusMeta = {
  present: { label: 'Present', tone: 'success' },
  late: { label: 'Late', tone: 'warning' },
  none: { label: 'No record', tone: 'neutral' },
  upcoming: { label: 'Upcoming', tone: 'neutral' },
};

// API Attendance -> shape used by the screens.
export const parseRecord = (r) => {
  const checkIn = r.checkIn && r.checkIn.at ? new Date(r.checkIn.at) : null;
  const checkOut = r.checkOut && r.checkOut.at ? new Date(r.checkOut.at) : null;
  const key = istDateKey(r.date);
  return {
    id: r._id,
    key,
    date: parseISODate(key),
    status: checkIn ? (r.isLate ? 'late' : 'present') : 'none',
    isLate: !!r.isLate,
    checkIn,
    checkOut,
    minutes: checkIn && checkOut ? minutesBetween(checkIn, checkOut) : null,
    workplaceName: (r.checkIn && r.checkIn.workplaceName) || (r.checkOut && r.checkOut.workplaceName) || null,
    distanceMeters: r.checkIn && typeof r.checkIn.distanceMeters === 'number' ? r.checkIn.distanceMeters : null,
  };
};

export const indexByDay = (apiList) => {
  const map = {};
  (apiList || []).forEach((r) => { const p = parseRecord(r); map[p.key] = p; });
  return map;
};

// Record for a calendar cell. Days with no record are "none" (past) or "upcoming" (future).
export const dayRecord = (date, map, now = new Date()) => {
  const rec = map[toISODate(date)];
  if (rec) return rec;
  return { date, status: startOfDay(date) > startOfDay(now) ? 'upcoming' : 'none' };
};

// Only what the data proves: days with a check-in, split by the server's late flag.
export const summarise = (map) => {
  const list = Object.values(map).filter((r) => r.checkIn);
  const late = list.filter((r) => r.isLate).length;
  return { present: list.length - late, late, worked: list.length };
};

// ---- Weekly loading (the list endpoint embeds each selfie, ~0.9 MB per record, so we fetch narrow windows) ----
// Calendar weeks start on Sunday, matching the calendar grid.
export const weekStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay());

// Week-start dates covering a month, newest first, skipping weeks that begin after today.
export const weeksOfMonth = (monthDate, now = new Date()) => {
  const first = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const last = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);
  const out = [];
  for (let w = weekStart(first); w <= last; w = new Date(w.getFullYear(), w.getMonth(), w.getDate() + 7)) {
    if (w <= startOfDay(now)) out.push(w);
  }
  return out.reverse();
};

// Records of a month from the flat day map.
export const monthMap = (map, monthDate) => {
  const prefix = toISODate(new Date(monthDate.getFullYear(), monthDate.getMonth(), 1)).slice(0, 7);
  const out = {};
  Object.keys(map).forEach((k) => { if (k.startsWith(prefix)) out[k] = map[k]; });
  return out;
};
