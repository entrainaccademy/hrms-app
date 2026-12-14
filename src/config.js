// Single place for environment configuration.
// Override with EXPO_PUBLIC_API_URL (e.g. in .env.local) without touching code.
export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || 'https://hrms-mireva.onrender.com/api').replace(/\/$/, '');

// The production backend is hosted on Render and can take a while to wake up.
export const REQUEST_TIMEOUT_MS = 60000;
