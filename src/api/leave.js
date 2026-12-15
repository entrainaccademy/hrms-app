import { request, ApiError } from './client';
import { LEAVE_SUBMIT_ENABLED } from '../config';

// GET /api/leave/types -> { leaveTypes: [{ _id, name, isPaid, isActive }] }
export const fetchLeaveTypes = async () => (await request('/leave/types')).leaveTypes || [];

// GET /api/leave/requests -> { leaveRequests: [...] }  (non-admins only ever receive their own)
export const fetchLeaveRequests = async () => (await request('/leave/requests')).leaveRequests || [];

const guard = () => {
  if (!LEAVE_SUBMIT_ENABLED) throw new ApiError('Sending leave requests is switched off in this test build. Nothing was sent.', { code: 'submit_disabled' });
};

// POST /api/leave/requests { leaveType, startDate, endDate, startSession?, endSession?, reason } -> 201 { leaveRequest }
// 400 invalid (e.g. inactive type), 409 overlaps a pending/approved request.
export const createLeaveRequest = async (body) => {
  guard();
  return (await request('/leave/requests', { method: 'POST', body })).leaveRequest;
};

// PATCH /api/leave/requests/{id}/cancel -> { leaveRequest }  (own pending requests only)
export const cancelLeaveRequest = async (id) => {
  guard();
  return (await request(`/leave/requests/${encodeURIComponent(id)}/cancel`, { method: 'PATCH' })).leaveRequest;
};
