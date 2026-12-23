import { formatDayMonth, parseISODate } from './date';

export const leaveStatusMeta = {
  pending: { label: 'Pending', tone: 'warning' },
  approved: { label: 'Approved', tone: 'primary' },
  rejected: { label: 'Rejected', tone: 'error' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
};

export const rangeLabel = (l) => {
  const a = parseISODate(l.from);
  const b = parseISODate(l.to);
  return l.from === l.to ? formatDayMonth(a) : `${formatDayMonth(a)} – ${formatDayMonth(b)}`;
};

// ---- Real API data (see api/leave.js) ----
const titleCase = (s = '') => String(s).trim().replace(/\s+/g, ' ').replace(/(^|\s)(\p{L})/gu, (m, sp, ch) => sp + ch.toUpperCase());
export const typeLabel = (name) => titleCase(name) || 'Leave';

// Icon per leave type name; anything unknown gets a neutral calendar icon.
export const typeIcon = (name = '') => {
  const n = name.toLowerCase();
  if (/sick|medical|health/.test(n)) return 'medkit-outline';
  if (/casual/.test(n)) return 'sunny-outline';
  if (/earn|annual|privilege|vacation/.test(n)) return 'airplane-outline';
  return 'calendar-outline';
};

// Leave dates are stored as UTC midnight, so the first 10 characters are the calendar day.
const dayKey = (v) => (v ? String(v).slice(0, 10) : null);

const personName = (p) => (p && typeof p === 'object' ? [p.firstName, p.lastName].filter(Boolean).join(' ') || null : null);

// API LeaveRequest -> the shape the leave screens use. `types` resolves a leaveType given only as an id.
export const parseLeave = (r, types = []) => {
  const t = r.leaveType && typeof r.leaveType === 'object' ? r.leaveType : types.find((x) => x._id === r.leaveType) || {};
  const id = r._id;
  return {
    id,
    ref: `#${String(id).slice(-6).toUpperCase()}`,
    typeId: t._id || (typeof r.leaveType === 'string' ? r.leaveType : null),
    typeName: typeLabel(t.name),
    icon: typeIcon(t.name),
    isPaid: t.isPaid !== false,
    from: dayKey(r.startDate),
    to: dayKey(r.endDate),
    days: Number(r.days) || 0,
    halfDay: !!(r.startSession || r.endSession),
    status: leaveStatusMeta[r.status] ? r.status : 'pending',
    reason: r.reason || '',
    appliedOn: dayKey(r.createdAt),
    approver: personName(r.reviewedBy),
    remarks: r.reviewNote || null,
  };
};

// Days the server will count: every calendar day in the range (no weekly-off rule), minus 0.5 for a half day.
export const estimateLeaveDays = (from, to, halfDay = false) => {
  if (!from || !to || to < from) return 0;
  const ms = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  return Math.round(ms / 86400000) + 1 - (halfDay ? 0.5 : 0);
};

// Approved and pending days per leave type, from the real requests (starting in `year`). No allowances: the API has none.
export const summariseLeave = (types, leaves, year) =>
  types.filter((t) => t.isActive !== false).map((t) => {
    const mine = leaves.filter((l) => l.typeId === t._id && l.from && Number(l.from.slice(0, 4)) === year);
    const sum = (s) => mine.filter((l) => l.status === s).reduce((a, l) => a + l.days, 0);
    return { id: t._id, label: typeLabel(t.name), icon: typeIcon(t.name), isPaid: t.isPaid !== false, approved: sum('approved'), pending: sum('pending') };
  });

export const formatDays = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
