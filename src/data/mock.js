// Mock data for UI preview only. Nothing here talks to a backend.
import { addDays, startOfDay, toISODate, daysInMonth, minutesBetween } from '../utils/date';

export const CURRENCY = '₹';

export const mockUser = {
  id: 'MRV-0142',
  name: 'Rohan Verma',
  firstName: 'Rohan',
  role: 'Operations Associate',
  department: 'Retail Operations',
  location: 'Mireva Central Outlet',
  manager: 'Priya Nair',
  email: 'rohan.verma@mireva.example',
  phone: '+91 98765 43210',
  joinedOn: '2023-03-13',
  employmentType: 'Full-time',
};

export const workLocation = {
  name: 'Mireva Central Outlet',
  address: '14 Market Road, Central District',
  radiusMeters: 150,
};

export const shift = {
  name: 'General Shift',
  startHour: 9,
  startMinute: 30,
  endHour: 18,
  endMinute: 30,
  graceMinutes: 10,
  breakLabel: '01:00 PM – 01:45 PM',
  startLabel: '09:30 AM',
  endLabel: '06:30 PM',
  hours: 9,
};

export const weeklySchedule = [
  { day: 'Mon', label: 'General Shift', time: '09:30 AM – 06:30 PM' },
  { day: 'Tue', label: 'General Shift', time: '09:30 AM – 06:30 PM' },
  { day: 'Wed', label: 'General Shift', time: '09:30 AM – 06:30 PM' },
  { day: 'Thu', label: 'General Shift', time: '09:30 AM – 06:30 PM' },
  { day: 'Fri', label: 'General Shift', time: '09:30 AM – 06:30 PM' },
  { day: 'Sat', label: 'Half Day Shift', time: '09:30 AM – 02:00 PM' },
  { day: 'Sun', label: 'Weekly Off', time: null },
];

export const upcomingShiftChanges = [
  { id: 's1', title: 'Evening Shift cover', date: addDays(startOfDay(new Date()), 9), time: '12:00 PM – 09:00 PM', note: 'Requested by Store Manager' },
];

const today0 = () => startOfDay(new Date());

export const leaveTypes = [
  { id: 'casual', label: 'Casual Leave', icon: 'sunny-outline', total: 12, used: 4 },
  { id: 'sick', label: 'Sick Leave', icon: 'medkit-outline', total: 8, used: 2 },
  { id: 'earned', label: 'Earned Leave', icon: 'airplane-outline', total: 15, used: 5 },
];

export const buildInitialLeaves = () => {
  const t = today0();
  return [
    {
      id: 'L-1042', type: 'casual', from: toISODate(addDays(t, 6)), to: toISODate(addDays(t, 7)), days: 2, halfDay: false,
      status: 'pending', reason: 'Family function out of town.', appliedOn: toISODate(addDays(t, -1)), approver: 'Priya Nair', remarks: null,
    },
    {
      id: 'L-1031', type: 'sick', from: toISODate(addDays(t, -12)), to: toISODate(addDays(t, -12)), days: 1, halfDay: false,
      status: 'approved', reason: 'Fever and doctor visit.', appliedOn: toISODate(addDays(t, -12)), approver: 'Priya Nair', remarks: 'Approved. Get well soon.',
    },
    {
      id: 'L-1017', type: 'earned', from: toISODate(addDays(t, -45)), to: toISODate(addDays(t, -43)), days: 3, halfDay: false,
      status: 'approved', reason: 'Short trip with family.', appliedOn: toISODate(addDays(t, -60)), approver: 'Priya Nair', remarks: 'Approved.',
    },
    {
      id: 'L-1009', type: 'casual', from: toISODate(addDays(t, -30)), to: toISODate(addDays(t, -30)), days: 1, halfDay: false,
      status: 'rejected', reason: 'Personal work.', appliedOn: toISODate(addDays(t, -34)), approver: 'Priya Nair',
      remarks: 'Team strength is below the minimum on the requested date. Please re-apply for another date.',
    },
  ];
};

// ---- Attendance history (deterministic pseudo-data) ----
const holidays = { '01-01': "New Year's Day", '01-26': 'Republic Day', '08-15': 'Independence Day', '10-02': 'Gandhi Jayanti', '12-25': 'Christmas Day' };

export const statusMeta = {
  present: { label: 'Present', tone: 'success' },
  late: { label: 'Late', tone: 'warning' },
  absent: { label: 'Absent', tone: 'error' },
  leave: { label: 'On leave', tone: 'info' },
  holiday: { label: 'Holiday', tone: 'neutral' },
  weekoff: { label: 'Weekly off', tone: 'neutral' },
  upcoming: { label: 'Upcoming', tone: 'neutral' },
};

const at = (date, h, m) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m);

export const getDayRecord = (date, leaves = [], todayRecord = null, now = new Date()) => {
  const d = startOfDay(date);
  const t = startOfDay(now);
  const iso = toISODate(d);
  const mmdd = iso.slice(5);

  if (d > t) return { date: d, status: 'upcoming' };
  if (d.getTime() === t.getTime() && todayRecord?.checkIn) {
    const lateBy = Math.max(0, minutesBetween(at(d, shift.startHour, shift.startMinute + shift.graceMinutes), todayRecord.checkIn));
    return {
      date: d, status: lateBy > 0 ? 'late' : 'present', checkIn: todayRecord.checkIn, checkOut: todayRecord.checkOut,
      minutes: todayRecord.checkOut ? minutesBetween(todayRecord.checkIn, todayRecord.checkOut) : null, lateBy,
    };
  }
  if (holidays[mmdd]) return { date: d, status: 'holiday', note: holidays[mmdd] };
  if (d.getDay() === 0) return { date: d, status: 'weekoff' };
  const onLeave = leaves.find((l) => l.status === 'approved' && iso >= l.from && iso <= l.to);
  if (onLeave) return { date: d, status: 'leave', note: onLeave.id };
  if (d.getTime() === t.getTime()) return { date: d, status: 'upcoming', note: 'Not checked in yet' };

  const n = (d.getDate() * 7 + (d.getMonth() + 1) * 3 + d.getFullYear()) % 13;
  if (n === 0) return { date: d, status: 'absent' };
  const late = n === 1 || n === 5;
  const inMin = late ? 18 + (n * 3) % 20 : (n * 4) % 8 - 4; // minutes after / before shift start
  const checkIn = at(d, shift.startHour, shift.startMinute + (late ? inMin : Math.abs(inMin)));
  const checkOut = at(d, d.getDay() === 6 ? 14 : 18, d.getDay() === 6 ? 5 : 32 + (n % 6));
  return { date: d, status: late ? 'late' : 'present', checkIn, checkOut, minutes: minutesBetween(checkIn, checkOut), lateBy: late ? inMin - shift.graceMinutes : 0 };
};

export const getMonthRecords = (monthDate, leaves, todayRecord, now = new Date()) => {
  const total = daysInMonth(monthDate);
  const out = [];
  for (let i = 1; i <= total; i += 1) {
    out.push(getDayRecord(new Date(monthDate.getFullYear(), monthDate.getMonth(), i), leaves, todayRecord, now));
  }
  return out;
};

export const summarise = (records) => {
  const s = { present: 0, late: 0, absent: 0, leave: 0, holiday: 0, weekoff: 0 };
  records.forEach((r) => { if (s[r.status] !== undefined) s[r.status] += 1; });
  const worked = s.present + s.late;
  const workingDays = worked + s.absent + s.leave;
  s.percentage = workingDays ? Math.round((worked / workingDays) * 100) : 0;
  return s;
};

// ---- Salary ----
export const buildSalarySlips = (now = new Date()) => {
  const out = [];
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  for (let i = 1; i <= 6; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const bump = (6 - i) * 250;
    const basic = 24000 + bump, hra = 9600, allowances = 4200, bonus = i === 1 ? 3000 : 0;
    const pf = 2880, tax = 1450, pt = 200;
    const gross = basic + hra + allowances + bonus;
    const deductions = pf + tax + pt;
    out.push({
      id: `slip-${d.getFullYear()}-${d.getMonth() + 1}`,
      label: `${names[d.getMonth()]} ${d.getFullYear()}`,
      short: `${names[d.getMonth()].slice(0, 3)} ${String(d.getFullYear()).slice(2)}`,
      earnings: [['Basic salary', basic], ['House rent allowance', hra], ['Special allowances', allowances], ...(bonus ? [['Performance bonus', bonus]] : [])],
      deductionItems: [['Provident fund', pf], ['Income tax (TDS)', tax], ['Professional tax', pt]],
      gross, deductions, net: gross - deductions,
      paidOn: new Date(d.getFullYear(), d.getMonth() + 1, 1),
      daysPaid: 30,
    });
  }
  return out;
};

// ---- Notifications ----
export const buildNotifications = (now = new Date()) => {
  const ago = (min) => new Date(now.getTime() - min * 60000);
  return [
    { id: 'n1', icon: 'checkmark-circle-outline', tone: 'success', title: 'Leave approved', body: 'Your sick leave request L-1031 was approved by Priya Nair.', time: ago(95), read: false },
    { id: 'n2', icon: 'time-outline', tone: 'warning', title: 'Check-in reminder', body: 'Your shift starts at 09:30 AM. Remember to check in on time.', time: ago(60 * 20), read: false },
    { id: 'n3', icon: 'wallet-outline', tone: 'info', title: 'Salary slip available', body: 'Your latest salary slip is ready to view.', time: ago(60 * 52), read: true },
    { id: 'n4', icon: 'swap-horizontal-outline', tone: 'info', title: 'Shift update', body: 'An evening shift cover has been scheduled for you next week.', time: ago(60 * 80), read: true },
    { id: 'n5', icon: 'close-circle-outline', tone: 'error', title: 'Leave request rejected', body: 'Casual leave request L-1009 was not approved. See remarks.', time: ago(60 * 24 * 29), read: true },
  ];
};
