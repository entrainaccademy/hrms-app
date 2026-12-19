// Mock data for UI preview only. Nothing here talks to a backend.
import { addDays, startOfDay } from '../utils/date';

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
