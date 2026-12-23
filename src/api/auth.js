import { request } from './client';

const ROLE_LABELS = {
  super_admin: 'Super Admin',
  hr_admin: 'HR Admin',
  manager: 'Manager',
  accountant: 'Accountant',
};

const MISSING = '—';

// Maps the API's AuthEmployee to the shape the existing screens already read.
// Fields that /auth/me does not return are shown as "—" until the Profile module loads them.
export const toUser = (e) => ({
  _id: e.id,
  id: e.employeeId,
  firstName: e.firstName,
  name: `${e.firstName || ''} ${e.lastName || ''}`.trim(),
  email: e.email,
  systemRole: e.role,
  role: ROLE_LABELS[e.role] || e.role || MISSING,
  department: MISSING,
  location: MISSING,
  manager: MISSING,
  phone: MISSING,
  employmentType: MISSING,
  joinedOn: null,
});

// POST /api/auth/login-phone  { phone } -> { token, employee }
// phone is the bare 10-digit number; it must be the one HR saved for the employee.
export const login = (phone) =>
  request('/auth/login-phone', { method: 'POST', body: { phone }, auth: false });

// GET /api/auth/me -> { employee }
export const fetchMe = () => request('/auth/me');
