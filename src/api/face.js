import { request } from './client';

// GET /api/attendance/face-enrollment/me -> { enrollment: null | { status: 'pending'|'approved'|'rejected', submittedAt, reviewedAt, reviewNote } }
// Not deployed on every backend: a 404 means face verification is not enabled on the server.
export const fetchEnrollment = async () => (await request('/attendance/face-enrollment/me')).enrollment || null;

// POST /api/attendance/face-enrollment/me { capture: 'data:image/jpeg;base64,...' } -> status 'pending'.
// The photo is a live camera capture (< 1.5 MB). HR approves it in person before check-in is possible.
export const submitEnrollment = async (capture) =>
  request('/attendance/face-enrollment/me', { method: 'POST', body: { capture }, timeout: 90000 });
