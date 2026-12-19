import { request } from './client';

// GET /api/notifications -> { notifications: [{ key, title, description, category, date, read }], unreadCount }
export const fetchNotifications = async () => (await request('/notifications')).notifications || [];
export const markNotificationRead = (key) => request(`/notifications/${encodeURIComponent(key)}/read`, { method: 'PATCH' });
export const markAllNotificationsRead = () => request('/notifications/read-all', { method: 'PATCH' });
export const dismissNotification = (key) => request(`/notifications/${encodeURIComponent(key)}`, { method: 'DELETE' });

// Server item -> the shape the Notifications screen draws.
export function toNotification(n) {
  const key = String(n.key || '');
  const declined = /declined|reject/i.test(n.title || '');
  const leave = key.startsWith('leave-');
  return {
    id: key,
    icon: leave ? (declined ? 'close-circle-outline' : 'checkmark-circle-outline') : n.category === 'attendance' ? 'time-outline' : 'notifications-outline',
    tone: declined ? 'error' : leave ? 'success' : 'info',
    title: n.title, body: n.description, time: new Date(n.date), read: !!n.read,
  };
}
