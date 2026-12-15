import { useCallback, useEffect, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, Button, Card, ErrorState, Header, Icon, InfoRow, Screen, StatusBadge, StepList } from '../components';
import { colors, spacing } from '../theme';
import { useApp } from '../context/AppContext';
import { fetchWorkplaces } from '../api/attendance';
import { formatDistance, nearestWorkplace } from '../utils/geo';

const GPS_TIMEOUT_MS = 25000;

const withTimeout = (promise, ms) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);

// 4. GPS location verification (real device location + nearest workplace from GET /api/attendance/workplaces)
export default function LocationCheck() {
  const { mode = 'in' } = useLocalSearchParams();
  const { faceRegistered, setPunchDraft, enrollment, refreshEnrollment } = useApp();
  const enrollState = enrollment.state;
  // If HR may have acted since we last looked, ask again (one small request).
  useEffect(() => {
    if (enrollState === 'none' || enrollState === 'pending' || enrollState === 'rejected') refreshEnrollment();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // phase: checking | ok | outside | denied | gpsError
  const [phase, setPhase] = useState('checking');
  const [step, setStep] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null); // { accuracy, nearest, workplacesKnown }
  const [canAskAgain, setCanAskAgain] = useState(true);
  const title = mode === 'out' ? 'Check out' : 'Check in';

  useEffect(() => {
    let alive = true;
    (async () => {
      setPhase('checking');
      setStep(0);
      setResult(null);
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (!alive) return;
        if (perm.status !== 'granted') {
          setCanAskAgain(perm.canAskAgain !== false);
          setPhase('denied');
          return;
        }
        if (!(await Location.hasServicesEnabledAsync())) {
          setPhase('gpsError');
          return;
        }
        let pos;
        try {
          pos = await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High, maximumAge: 0 }), GPS_TIMEOUT_MS);
        } catch {
          if (alive) setPhase('gpsError');
          return;
        }
        if (!alive) return;
        setStep(1);
        const { latitude, longitude, accuracy } = pos.coords;
        // The workplace list is used to show distance before submitting. The server remains the final check.
        let workplaces = null;
        try {
          workplaces = await fetchWorkplaces();
        } catch (e) {
          if (e.status === 401) return; // session ended; the auth guard handles navigation
        }
        if (!alive) return;
        setStep(2);
        const nearest = workplaces && workplaces.length ? nearestWorkplace(workplaces, latitude, longitude) : null;
        setPunchDraft({ mode, latitude, longitude, accuracy, workplace: nearest ? nearest.workplace : null, distance: nearest ? nearest.distance : null, selfie: null });
        setResult({ accuracy, nearest, workplacesKnown: !!nearest });
        if (nearest && nearest.distance > nearest.workplace.radiusMeters) setPhase('outside');
        else setPhase('ok');
      } catch {
        if (alive) setPhase('gpsError');
      }
    })();
    return () => { alive = false; };
  }, [attempt, mode, setPunchDraft]);

  const next = useCallback(() => {
    // Server face enrollment: anything but 'approved' goes to the registration / status screen.
    if (enrollState === 'none' || enrollState === 'pending' || enrollState === 'rejected') router.replace(`/face-register?mode=${mode}`);
    else if (enrollState !== 'approved' && mode === 'in' && !faceRegistered) router.replace(`/face-register?mode=${mode}`); // server has no face API: local guide
    else router.replace(`/selfie?mode=${mode}`);
  }, [mode, faceRegistered, enrollState]);

  const retry = () => setAttempt((a) => a + 1);
  const openSettings = () => { if (Platform.OS !== 'web') Linking.openSettings(); else retry(); };

  const wp = result?.nearest?.workplace;
  const steps = [
    { label: 'Getting your location', state: step > 0 ? 'done' : 'active' },
    { label: 'Checking GPS accuracy', state: step > 1 ? 'done' : step === 1 ? 'active' : 'pending' },
    { label: 'Finding your work zone', state: step > 2 || phase !== 'checking' ? 'done' : step === 2 ? 'active' : 'pending' },
  ];

  const retryFooter = (<><Button title="Try again" icon="refresh-outline" onPress={retry} /><Button title="Cancel" variant="ghost" onPress={() => router.back()} /></>);

  return (
    <Screen
      header={<Header title={title} subtitle="Step 1 of 3 · Location" />}
      footer={
        phase === 'ok' ? <Button title="Continue" icon="arrow-forward-outline" onPress={next} />
          : phase === 'outside' || phase === 'gpsError' ? retryFooter
            : phase === 'denied' ? (<><Button title={canAskAgain ? 'Allow location' : 'Open settings'} icon={canAskAgain ? 'location-outline' : 'settings-outline'} onPress={canAskAgain ? retry : openSettings} /><Button title="Cancel" variant="ghost" onPress={() => router.back()} /></>)
              : null
      }
    >
      <Radar tone={phase === 'outside' || phase === 'denied' || phase === 'gpsError' ? 'error' : phase === 'ok' ? 'success' : 'idle'} />

      {phase === 'checking' ? (
        <View style={{ marginTop: spacing.xxl }}>
          <AppText variant="h2" accessibilityLiveRegion="polite">Verifying your location</AppText>
          <AppText variant="small" style={{ marginTop: spacing.xs, marginBottom: spacing.xl }}>Please stay where you are. This only takes a moment.</AppText>
          <StepList steps={steps} />
        </View>
      ) : null}

      {phase === 'ok' && wp ? (
        <View style={{ marginTop: spacing.xxl }} accessibilityLiveRegion="polite">
          <StatusBadge label="Within work zone" tone="success" />
          <AppText variant="h2" style={{ marginTop: spacing.md }}>You&apos;re at {wp.name}</AppText>
          <Card padded={false} style={{ marginTop: spacing.xl }}>
            <InfoRow label="Distance from workplace" value={formatDistance(result.nearest.distance)} />
            <InfoRow label="Allowed radius" value={`${Math.round(wp.radiusMeters)} m`} />
            <InfoRow label="GPS accuracy" value={`± ${Math.round(result.accuracy)} m`} last />
          </Card>
        </View>
      ) : null}

      {phase === 'ok' && !wp ? (
        <View style={{ marginTop: spacing.xxl }} accessibilityLiveRegion="polite">
          <StatusBadge label="Location captured" tone="info" />
          <AppText variant="h2" style={{ marginTop: spacing.md }}>Your location is ready</AppText>
          <AppText variant="small" style={{ marginTop: spacing.xs }}>Your work zone is confirmed by the server when you submit.</AppText>
          <Card padded={false} style={{ marginTop: spacing.xl }}>
            <InfoRow label="GPS accuracy" value={`± ${Math.round(result.accuracy)} m`} last />
          </Card>
        </View>
      ) : null}

      {phase === 'outside' ? (
        <ErrorState
          icon="location-outline"
          title="You're outside the work zone"
          message={`You appear to be ${formatDistance(result.nearest.distance)} from ${wp.name}. Move within ${Math.round(wp.radiusMeters)} m of the workplace to ${mode === 'out' ? 'check out' : 'check in'}.`}
          actionLabel={null}
          style={{ paddingTop: spacing.xl }}
        />
      ) : null}

      {phase === 'denied' ? (
        <ErrorState
          icon="location-outline"
          title="Location access needed"
          message="Mireva Staff needs your location to confirm you are at your workplace. Please allow location access."
          actionLabel={null}
          style={{ paddingTop: spacing.xl }}
        />
      ) : null}

      {phase === 'gpsError' ? (
        <ErrorState
          icon="location-outline"
          title="Couldn't get your location"
          message="Make sure location services (GPS) are turned on and try again. Moving to an open area can help."
          actionLabel={null}
          style={{ paddingTop: spacing.xl }}
        />
      ) : null}
    </Screen>
  );
}

function Radar({ tone }) {
  const c = tone === 'success' ? colors.success : tone === 'error' ? colors.error : colors.secondary;
  return (
    <View style={styles.radar} accessible accessibilityLabel="Location radar graphic">
      <View style={[styles.ring, { width: '100%', borderColor: colors.border }]} />
      <View style={[styles.ring, { width: '70%', borderColor: colors.borderStrong }]} />
      <View style={[styles.ring, { width: '40%', borderColor: c }]} />
      <Icon name="location-outline" size={34} color={c} />
    </View>
  );
}

const styles = StyleSheet.create({
  radar: { alignSelf: 'center', width: '72%', maxWidth: 280, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', marginTop: spacing.lg },
  ring: { position: 'absolute', aspectRatio: 1, borderRadius: 999, borderWidth: 1.5 },
});
