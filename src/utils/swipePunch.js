import * as Location from 'expo-location';
import { punch } from '../api/attendance';

const GPS_TIMEOUT_MS = 20000;
const RECENT_FIX_MS = 30000; // a fix this fresh is reused instead of waiting for a new one
const RECENT_FIX_ACCURACY_M = 100; // ...as long as it is accurate to 100 m or better (work zones are 200 m+)
const withTimeout = (promise, ms) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);

export class PunchFailure extends Error {
  constructor(title, message, kind = 'other') { super(message); this.title = title; this.kind = kind; }
}

// Reads the phone's location (asks permission the first time). Uses a fresh recent fix when there is one, otherwise
// asks for a new one in balanced mode, which locks on much faster than high accuracy. The server still checks the
// work zone using these coordinates.
async function readPosition() {
  const perm = await Location.requestForegroundPermissionsAsync();
  if (perm.status !== 'granted') throw new PunchFailure('Location permission needed', 'Allow location access for Mireva Staff in your phone settings, then swipe again.', 'denied');
  if (!(await Location.hasServicesEnabledAsync())) throw new PunchFailure('Location is off', 'Turn on location (GPS) on your phone, then swipe again.', 'gps');
  try {
    const recent = await Location.getLastKnownPositionAsync({ maxAge: RECENT_FIX_MS, requiredAccuracy: RECENT_FIX_ACCURACY_M });
    if (recent) return recent.coords;
  } catch { /* no recent fix: ask for a new one */ }
  try {
    const pos = await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced, maximumAge: 0 }), GPS_TIMEOUT_MS);
    return pos.coords;
  } catch {
    throw new PunchFailure("Couldn't get your location", 'Move to an open area and swipe again.', 'gps');
  }
}

// Called when Home opens: if location is already allowed, take a fix quietly so the next swipe can reuse it.
// Never asks for permission and never shows an error.
export async function warmUpLocation() {
  try {
    const perm = await Location.getForegroundPermissionsAsync();
    if (perm.status !== 'granted' || !(await Location.hasServicesEnabledAsync())) return;
    await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), GPS_TIMEOUT_MS);
  } catch { /* best effort only */ }
}

const describe = (e, mode) => {
  if (e instanceof PunchFailure) return e;
  const msg = e.message || '';
  if (e.code === 'submit_disabled') return new PunchFailure('Sending is switched off', msg, 'config');
  if (e.status === 403 && /outside|radius|too far|away/i.test(msg)) return new PunchFailure("You're outside the work zone", msg || 'Move closer to your workplace and try again.', 'zone');
  if (e.status === 403 || e.status === 503) return new PunchFailure('Attendance not recorded', `${msg || 'The server could not accept this attendance.'} Nothing was recorded.`, 'server');
  if (e.status === 409) return new PunchFailure(mode === 'out' ? 'Check-out not possible' : 'Already checked in', msg, 'conflict');
  if (e.status === 400) return new PunchFailure('Attendance unavailable', msg || 'No workplace has been configured yet. Please contact HR.', 'config');
  if (e.code === 'timeout' || e.code === 'network') return new PunchFailure("Couldn't confirm your attendance", `${msg} Pull to refresh Home to see whether it was recorded before trying again.`, 'network');
  return new PunchFailure("Couldn't record attendance", msg || 'Something went wrong. Please try again.');
};

// Swipe-only attendance: read the location, then send check-in / check-out straight away (no selfie step).
// Returns the saved record, or throws a PunchFailure with a message that can be shown as-is.
export async function swipePunch(mode, onPhase) {
  try {
    onPhase?.('locating');
    const { latitude, longitude } = await readPosition();
    onPhase?.('sending');
    return await punch(mode, { latitude, longitude });
  } catch (e) {
    throw describe(e, mode);
  }
}
