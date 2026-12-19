// Hands a "punch succeeded" message from a screen that is about to close (the selfie flow) to Home, which
// shows it once as a top toast. Kept in memory only, so it never shows again after being read or after a restart.
let pending = null;
export const setPendingPunchToast = (mode) => { pending = mode === 'out' ? 'out' : 'in'; };
export const takePendingPunchToast = () => { const m = pending; pending = null; return m; };
export const punchToastMessage = (mode) => (mode === 'out' ? 'Checked out successfully' : 'Checked in successfully');
