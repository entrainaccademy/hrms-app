// Single place for environment configuration.
// Override with EXPO_PUBLIC_API_URL (e.g. in .env.local) without touching code.
export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || 'https://hrms-mireva.onrender.com/api').replace(/\/$/, '');

// The production backend is hosted on Render and can take a while to wake up.
export const REQUEST_TIMEOUT_MS = 60000;

// Home's "This month" card is filled in the background, one week per request, after today's status has loaded.
// Each attendance record in the list API carries its selfie images (~0.9 MB), so set this to false to load the
// month only when the Attendance tab is opened.
export const AUTO_LOAD_MONTH_SUMMARY = true;
