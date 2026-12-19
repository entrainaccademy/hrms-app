import { request } from './client';

// GET /api/employees/{id} -> { employee }  (staff can read their own record)
export const fetchEmployee = (id) => request(`/employees/${id}`);

const dash = (v) => (v === undefined || v === null || String(v).trim() === '' ? '—' : String(v));

// "09:30" / "9:30 AM" / "21:00" -> "09:30 AM"; anything else is ignored.
const to12h = (v) => {
  const m = /^\s*(\d{1,2}):(\d{2})\s*([AaPp][Mm])?\s*$/.exec(String(v ?? ''));
  if (!m) return null;
  let h = Number(m[1]); const min = Number(m[2]);
  if (m[3]) { const pm = m[3].toLowerCase() === 'pm'; h = (h % 12) + (pm ? 12 : 0); }
  if (h > 23 || min > 59) return null;
  return `${String(h % 12 || 12).padStart(2, '0')}:${String(min).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};

// The employee's own shift (HRMS now has several named shifts, one per employee). Expected populated on the
// employee as { name, startTime, endTime }; returns null when it is missing or has another shape.
const toShift = (sh) => {
  if (!sh || typeof sh !== 'object') return null;
  const start = to12h(sh.startTime ?? sh.start);
  const end = to12h(sh.endTime ?? sh.end);
  return start && end ? { name: sh.name || null, label: `${start} - ${end}` } : null;
};

// Keeps only the fields the Profile screen shows (salary, documents etc. are never stored).
export const toProfile = (e) => ({
  phone: dash(e.phone),
  department: dash(e.department && typeof e.department === 'object' ? e.department.name : e.department),
  shift: toShift(e.shift),
  joinedOn: e.joiningDate ? String(e.joiningDate).slice(0, 10) : null,
  // The HRMS field name for date of birth is not documented here, so the usual spellings are accepted.
  dob: [e.dateOfBirth, e.dob, e.birthDate, e.dateofbirth, e.birthday].map((v) => (v ? String(v).slice(0, 10) : null)).find(Boolean) || null,
});
