import { formatDayMonth, parseISODate } from './date';

export const leaveStatusMeta = {
  pending: { label: 'Pending', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'error' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
};

export const rangeLabel = (l) => {
  const a = parseISODate(l.from);
  const b = parseISODate(l.to);
  return l.from === l.to ? formatDayMonth(a) : `${formatDayMonth(a)} – ${formatDayMonth(b)}`;
};
