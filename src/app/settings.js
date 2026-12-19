import { useState } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';
import { router } from 'expo-router';
import { AppText, Button, Card, ConfirmDialog, Header, ListRow, Screen, SectionHeader, SwitchRow, useSnackbar } from '../components';
import { spacing } from '../theme';
import { useApp } from '../context/AppContext';
import { APP_VERSION } from '../config';

// 18. Settings and logout
export default function Settings() {
  const { prefs, setPrefs, setAppLock, logout } = useApp();
  const [confirm, setConfirm] = useState(false);
  const [snack, show] = useSnackbar();
  const toggle = (k) => (v) => setPrefs((p) => ({ ...p, [k]: v }));

  // Turning App lock on first checks the phone has a fingerprint / face / screen lock, and that it is you.
  const toggleLock = async (v) => {
    if (!v) { setAppLock(false); return; }
    try {
      const secured = (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
      if (!secured) { show('Set up a fingerprint, face or screen lock in your phone settings first.'); return; }
      const res = await LocalAuthentication.authenticateAsync({ promptMessage: 'Confirm to turn on App lock' });
      if (res.success) setAppLock(true); else show('App lock was not turned on.');
    } catch {
      show('App lock is not available on this device.');
    }
  };

  const doLogout = () => {
    setConfirm(false);
    logout();
    router.replace('/login');
  };

  return (
    <>
      <Screen header={<Header title="Settings" />}>
        <SectionHeader title="Preferences" style={{ marginTop: spacing.sm }} />
        <Card padded={false}>
          <SwitchRow icon="notifications-outline" title="Push notifications" subtitle="Leave, salary and shift updates" value={prefs.push} onValueChange={toggle('push')} />
          <SwitchRow icon="alarm-outline" title="Attendance reminders" subtitle="Reminder before shift start and end" value={prefs.reminders} onValueChange={toggle('reminders')} />
          <SwitchRow icon="finger-print-outline" title="App lock" subtitle="Ask for fingerprint, face or screen lock to open the app" value={prefs.biometricLock} onValueChange={toggleLock} last />
        </Card>

        <SectionHeader title="Support" />
        <Card padded={false}>
          <ListRow icon="help-circle-outline" title="Help & support" onPress={() => router.push('/help')} />
          <ListRow icon="shield-checkmark-outline" title="Privacy policy" onPress={() => router.push('/privacy')} />
          <ListRow icon="information-circle-outline" title="About Mireva Staff" subtitle={`Version ${APP_VERSION}`} onPress={() => router.push('/about')} last />
        </Card>

        <Button title="Log out" variant="danger" icon="log-out-outline" onPress={() => setConfirm(true)} style={{ marginTop: spacing.xxl }} />
        <AppText variant="caption" align="center" style={{ marginTop: spacing.lg }}>Mireva Staff · v{APP_VERSION}</AppText>

        <ConfirmDialog
          visible={confirm}
          title="Log out?"
          message="You'll need to sign in again with your email and password."
          confirmLabel="Log out"
          destructive
          onCancel={() => setConfirm(false)}
          onConfirm={doLogout}
        />
      </Screen>
      {snack}
    </>
  );
}
