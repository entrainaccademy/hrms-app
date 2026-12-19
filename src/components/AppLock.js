import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Image, StyleSheet, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppText from './AppText';
import Button from './Button';
import { colors, spacing } from '../theme';
import { useApp } from '../context/AppContext';

const GRACE_MS = 30 * 1000; // short trips to the camera, permission dialogs or the share sheet don't lock the app

// Covers the whole app until the phone's fingerprint / face / screen lock is passed. Only active when
// "App lock" is on in Settings, and only for a signed-in user.
export default function AppLock() {
  const { user, booting, prefs, lockReady, logout } = useApp();
  const enabled = !!user && prefs.biometricLock;
  const [locked, setLocked] = useState(false);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const coldChecked = useRef(false);
  const leftAt = useRef(null);

  // Cold start with a restored session
  useEffect(() => {
    if (booting || !lockReady || coldChecked.current) return;
    coldChecked.current = true;
    if (enabled) setLocked(true); // eslint-disable-line react-hooks/set-state-in-effect
  }, [booting, lockReady, enabled]);

  // Coming back after being away
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') leftAt.current = Date.now();
      else if (s === 'active') {
        if (enabled && leftAt.current && Date.now() - leftAt.current > GRACE_MS) setLocked(true);
        leftAt.current = null;
      }
    });
    return () => sub.remove();
  }, [enabled]);

  const unlock = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock Mireva Staff', cancelLabel: 'Cancel' });
      if (res.success) setLocked(false);
      else if (res.error === 'not_enrolled' || res.error === 'passcode_not_set') setMessage('No fingerprint, face or screen lock is set up on this phone. Log out to continue.');
      else if (res.error !== 'user_cancel' && res.error !== 'system_cancel' && res.error !== 'app_cancel') setMessage('Could not verify it is you. Please try again.');
    } catch {
      setMessage('Could not open the unlock screen. Please try again.');
    } finally {
      setBusy(false);
    }
  }, [busy]);

  const show = locked && enabled;
  useEffect(() => {
    if (!show) return undefined;
    const t = setTimeout(unlock, 300); // prompt straight away
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  if (!show) return null;
  return (
    <View style={styles.overlay} accessibilityViewIsModal>
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode="contain" accessible={false} />
          <AppText variant="h2" style={{ marginTop: spacing.xxl }}>Mireva Staff is locked</AppText>
          <AppText variant="small" align="center" style={{ marginTop: spacing.xs }}>Use your fingerprint, face or screen lock to continue.</AppText>
          {message ? <AppText variant="small" color={colors.error} align="center" style={{ marginTop: spacing.md }}>{message}</AppText> : null}
        </View>
        <View style={styles.actions}>
          <Button title="Unlock" icon="finger-print-outline" onPress={unlock} loading={busy} />
          <Button title="Log out" variant="ghost" onPress={() => { setLocked(false); logout(); }} />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.background, zIndex: 1000, elevation: 1000 },
  safe: { flex: 1, paddingHorizontal: spacing.xl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 84, height: 115 },
  actions: { gap: spacing.sm, paddingBottom: spacing.xl },
});
