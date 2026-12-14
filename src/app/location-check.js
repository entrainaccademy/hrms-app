import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, Button, Card, ErrorState, Header, Icon, InfoRow, Screen, StatusBadge, StepList } from '../components';
import { colors, spacing } from '../theme';
import { useApp } from '../context/AppContext';
import { workLocation } from '../data/mock';

// 4. GPS location verification (simulated — no real location is read)
export default function LocationCheck() {
  const { mode = 'in' } = useLocalSearchParams();
  const { consumeOutcome, faceRegistered } = useApp();
  const [phase, setPhase] = useState('checking'); // checking | ok | outside
  const [step, setStep] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const title = mode === 'out' ? 'Check out' : 'Check in';

  useEffect(() => {
    setPhase('checking');
    setStep(0);
    const a = setTimeout(() => setStep(1), 900);
    const b = setTimeout(() => setStep(2), 1700);
    const c = setTimeout(() => setPhase(consumeOutcome('location_error') ? 'outside' : 'ok'), 2300);
    return () => [a, b, c].forEach(clearTimeout);
  }, [attempt, consumeOutcome]);

  const next = () => {
    if (mode === 'in' && !faceRegistered) router.replace(`/face-register?mode=${mode}`);
    else router.replace(`/selfie?mode=${mode}`);
  };

  const steps = [
    { label: 'Getting your location', state: step > 0 ? 'done' : 'active' },
    { label: 'Checking GPS accuracy', state: step > 1 ? 'done' : step === 1 ? 'active' : 'pending' },
    { label: `Matching ${workLocation.name}`, state: step > 2 || phase !== 'checking' ? 'done' : step === 2 ? 'active' : 'pending' },
  ];

  return (
    <Screen
      header={<Header title={title} subtitle="Step 1 of 3 · Location" />}
      footer={
        phase === 'ok' ? <Button title="Continue" icon="arrow-forward-outline" onPress={next} />
          : phase === 'outside' ? (<><Button title="Try again" icon="refresh-outline" onPress={() => setAttempt((a) => a + 1)} /><Button title="Cancel" variant="ghost" onPress={() => router.back()} /></>)
            : null
      }
    >
      <Radar tone={phase === 'outside' ? 'error' : phase === 'ok' ? 'success' : 'idle'} />

      {phase === 'checking' ? (
        <View style={{ marginTop: spacing.xxl }}>
          <AppText variant="h2" accessibilityLiveRegion="polite">Verifying your location</AppText>
          <AppText variant="small" style={{ marginTop: spacing.xs, marginBottom: spacing.xl }}>Please stay where you are. This only takes a moment.</AppText>
          <StepList steps={steps} />
        </View>
      ) : null}

      {phase === 'ok' ? (
        <View style={{ marginTop: spacing.xxl }} accessibilityLiveRegion="polite">
          <StatusBadge label="Within work zone" tone="success" />
          <AppText variant="h2" style={{ marginTop: spacing.md }}>You're at {workLocation.name}</AppText>
          <AppText variant="small" style={{ marginTop: spacing.xs }}>{workLocation.address}</AppText>
          <Card padded={false} style={{ marginTop: spacing.xl }}>
            <InfoRow label="Distance from outlet" value="42 m" />
            <InfoRow label="Allowed radius" value={`${workLocation.radiusMeters} m`} />
            <InfoRow label="GPS accuracy" value="± 8 m" last />
          </Card>
        </View>
      ) : null}

      {phase === 'outside' ? (
        <ErrorState
          icon="location-outline"
          title="You're outside the work zone"
          message={`You appear to be 1.4 km from ${workLocation.name}. Move within ${workLocation.radiusMeters} m of the outlet to ${mode === 'out' ? 'check out' : 'check in'}.`}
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
