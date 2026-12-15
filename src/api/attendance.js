import { request, ApiError } from './client';
import { PUNCH_SUBMIT_ENABLED } from '../config';

// GET /api/attendance/workplaces -> { workplaces: [{ name, latitude, longitude, radiusMeters, shiftStartTime, graceMinutes, isActive }] }
export const fetchWorkplaces = async () => (await request('/attendance/workplaces')).workplaces || [];

// GET /api/attendance/me?from=YYYY-MM-DD&to=YYYY-MM-DD -> { attendance: [...] }  (own records only)
export const fetchMyAttendance = async (range = {}) =>
  (await request('/attendance/me', { query: { from: range.from, to: range.to } })).attendance || [];

// POST /api/attendance/check-in | /check-out  { latitude, longitude, selfie } -> { attendance }
// 400 no workplace configured, 403 outside radius, 409 already checked in/out (or not checked in yet).
export const punch = async (kind, { latitude, longitude, selfie }) => {
  if (!PUNCH_SUBMIT_ENABLED) throw new ApiError('Sending attendance is switched off in this test build. Nothing was sent.', { code: 'submit_disabled' });
  return (await request(kind === 'out' ? '/attendance/check-out' : '/attendance/check-in', {
    method: 'POST',
    body: { latitude, longitude, selfie },
    timeout: 90000,
  })).attendance;
};
