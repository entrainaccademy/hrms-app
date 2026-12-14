const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const monthNames = MONTHS;
export const weekdayShort = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const pad = (n) => String(n).padStart(2, '0');

export const toISODate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const parseISODate = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
export const daysInMonth = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
export const isSameDay = (a, b) => !!a && !!b && toISODate(a) === toISODate(b);

export const formatTime = (d) => {
  if (!d) return '--:--';
  let h = d.getHours();
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${pad(h)}:${pad(d.getMinutes())} ${ap}`;
};

export const formatClock = (d) => {
  let h = d.getHours();
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return { time: `${pad(h)}:${pad(d.getMinutes())}`, seconds: pad(d.getSeconds()), period: ap };
};

export const formatLongDate = (d) => `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
export const formatShortDate = (d) => `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
export const formatDayMonth = (d) => `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
export const formatMonthYear = (d) => `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
export const weekdayName = (d) => DAYS[d.getDay()];

export const formatDuration = (minutes) => {
  if (minutes == null || Number.isNaN(minutes)) return '--';
  const m = Math.max(0, Math.round(minutes));
  return `${Math.floor(m / 60)}h ${pad(m % 60)}m`;
};

export const minutesBetween = (a, b) => Math.round((b.getTime() - a.getTime()) / 60000);

export const greeting = (d = new Date()) => {
  const h = d.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

// Working days between two dates (inclusive), Sundays excluded.
export const countLeaveDays = (from, to, halfDay = false) => {
  if (!from || !to || to < from) return 0;
  let count = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) {
    if (d.getDay() !== 0) count += 1;
  }
  return halfDay ? Math.max(0.5, count - 0.5) : count;
};

export const relativeTime = (d, now = new Date()) => {
  const mins = minutesBetween(d, now);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  if (mins < 60 * 24) return `${Math.floor(mins / 60)} hr ago`;
  const days = Math.floor(mins / (60 * 24));
  return days === 1 ? 'Yesterday' : `${days} days ago`;
};
