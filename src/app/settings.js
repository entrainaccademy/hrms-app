import { useState } from 'react';
import { router } from 'expo-router';
import { AppText, Button, Card, ConfirmDialog, Header, ListRow, Screen, SectionHeader, SwitchRow, useSnackbar } from '../components';
import { colors, spacing } from '../theme';
import { useApp } from '../context/AppContext';

// 18. Settings and logout
export default function Settings() {
  const { prefs, setPrefs, logout } = useApp();
  const [confirm, setConfirm] = useState(false);
  const [snack, show] = useSnackbar();
  const toggle = (k) => (v) => setPrefs((p) => ({ ...p, [k]: v }));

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
          <SwitchRow icon="finger-print-outline" title="App lock" subtitle="Require biometrics to open the app" value={prefs.biometricLock} onValueChange={toggle('biometricLock')} last />
        </Card>

        <SectionHeader title="Support" />
        <Card padded={false}>
          <ListRow icon="help-circle-outline" title="Help & support" onPress={() => show('Help centre opens here')} />
          <ListRow icon="shield-checkmark-outline" title="Privacy policy" onPress={() => show('Privacy policy opens here')} />
          <ListRow icon="information-circle-outline" title="About Mireva Staff" subtitle="Version 1.0.0 (UI preview)" showChevron={false} last />
        </Card>

        <Button title="Log out" variant="danger" icon="log-out-outline" onPress={() => setConfirm(true)} style={{ marginTop: spacing.xxl }} />
        <AppText variant="caption" align="center" style={{ marginTop: spacing.lg }}>Mireva Staff · v1.0.0</AppText>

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
