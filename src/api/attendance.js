import { request, ApiError } from './client';
import { PUNCH_SUBMIT_ENABLED } from '../config';

// GET /api/attendance/workplaces -> { workplaces: [{ name, latitude, longitude, radiusMeters, shiftStartTime, graceMinutes, isActive }] }
export const fetchWorkplaces = async () => (await request('/attendance/workplaces')).workplaces || [];

// GET /api/attendance/me?from=YYYY-MM-DD&to=YYYY-MM-DD -> { attendance: [...] }  (own records only)
export const fetchMyAttendance = async (range = {}) =>
  (await request('/attendance/me', { query: { from: range.from, to: range.to } })).attendance || [];

// POST /api/attendance/check-in | /check-out  { latitude, longitude, selfie } -> { attendance }
// 400 no workplace configured, 403 outside radius, 409 already checked in/out (or not checked in yet).
export const punch = async (kind, { latitude, longitude, selfie = null }) => {
  if (!PUNCH_SUBMIT_ENABLED) throw new ApiError('Sending attendance is switched off in this test build. Nothing was sent.', { code: 'submit_disabled' });
  return (await request(kind === 'out' ? '/attendance/check-out' : '/attendance/check-in', {
    method: 'POST',
    body: { latitude, longitude, ...(selfie ? { selfie } : {}) },
    timeout: 90000,
  })).attendance;
};

// POST /api/attendance/requests { date: 'YYYY-MM-DD', checkInTime?: 'HH:MM', checkOutTime?: 'HH:MM' (24-hour, IST), reason }
//   -> 201 { attendanceRequest }.  The server needs a check-in time, a check-out time, or both (it answered
//   "Validation failed: provide a check-in time, a check-out time, or both" to the earlier { type, time } body).
// Proposed contract for "Add Punch Time" (a missed or wrong punch for HR to approve); change the path/fields here
// if the HRMS uses different ones. 400 invalid, 409 a request already exists for that time, 403 not allowed.
export const createPunchRequest = async ({ date, type, time, reason }) => {
  if (!PUNCH_SUBMIT_ENABLED) throw new ApiError('Sending is switched off in this test build. Nothing was sent.', { code: 'submit_disabled' });
  try {
    return (await request('/attendance/requests', { method: 'POST', body: { date, ...(type === 'out' ? { checkOutTime: time } : { checkInTime: time }), reason } })).attendanceRequest;
  } catch (e) {
    if (e.status === 404) throw new ApiError("The HRMS doesn't accept attendance requests yet. Please contact HR.", { status: 404 });
    // A 400 "Validation failed" carries the fields it objects to; show them so the cause is visible.
    const d = e.data || {};
    const list = d.errors || d.details || d.issues || d.fields;
    const lines = Array.isArray(list)
      ? list.map((x) => (typeof x === 'string' ? x : [x.path || x.field || x.param, x.message || x.msg].filter(Boolean).join(': '))).filter(Boolean)
      : list && typeof list === 'object' ? Object.entries(list).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? JSON.stringify(v) : v}`) : [];
    if (e.status === 400 && lines.length) throw new ApiError(`${e.message} — ${lines.join('; ')}`, { status: 400, data: d });
    throw e;
  }
};
