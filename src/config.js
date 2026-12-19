import Constants from 'expo-constants';
// Single place for environment configuration.
// Override with EXPO_PUBLIC_API_URL (e.g. in .env.local) without touching code.
export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || 'https://hrms-mireva.onrender.com/api').replace(/\/$/, '');

// The production backend is hosted on Render and can take a while to wake up.
export const REQUEST_TIMEOUT_MS = 60000;

// Home's "This month" card is filled in the background, one week per request, after today's status has loaded.
// Each attendance record in the list API carries its selfie images (~0.9 MB), so set this to false to load the
// month only when the Attendance tab is opened.
export const AUTO_LOAD_MONTH_SUMMARY = true;

// Test safety switch: start the dev server with EXPO_PUBLIC_PUNCH_SUBMIT=off to make the app refuse to send
// check-in / check-out (and the selfie) to the backend. Anything else (or unset) keeps normal behaviour.
export const PUNCH_SUBMIT_ENABLED = process.env.EXPO_PUBLIC_PUNCH_SUBMIT !== 'off';

// Test safety switch for leave: start the dev server with EXPO_PUBLIC_LEAVE_SUBMIT=off to make the app refuse to send
// (or cancel) leave requests before any network call. Anything else (or unset) keeps normal behaviour.
export const LEAVE_SUBMIT_ENABLED = process.env.EXPO_PUBLIC_LEAVE_SUBMIT !== 'off';

// Attendance is swipe-only by default: no location page, selfie page or submit page, and no selfie is sent.
// Set EXPO_PUBLIC_SELFIE_REQUIRED=on to bring back the original location -> selfie -> submit flow (code is kept).
export const SELFIE_REQUIRED = process.env.EXPO_PUBLIC_SELFIE_REQUIRED === 'on';

export const APP_VERSION = Constants.expoConfig?.version || '1.0.0';
