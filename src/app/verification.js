import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, Button, Card, ErrorState, Header, InfoRow, EmptyState, Screen, StepList } from '../components';
import { colors, spacing } from '../theme';
import { useApp } from '../context/AppContext';
import { workLocation } from '../data/mock';

// 7. Face verification status (simulated result)
export default function Verification() {
  const { mode = 'in' } = useLocalSearchParams();
  const { consumeOutcome, recordCheckIn, recordCheckOut } = useApp();
  const [phase, setPhase] = useState('verifying'); // verifying | match | mismatch
  const [step, setStep] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const recorded = useRef(false);

  useEffect(() => {
    setPhase('verifying');
    setStep(0);
    recorded.current = false;
    const a = setTimeout(() => setStep(1), 900);
    const b = setTimeout(() => setStep(2), 1700);
    const c = setTimeout(() => setPhase(consumeOutcome('face_error') ? 'mismatch' : 'match'), 2400);
    return () => [a, b, c].forEach(clearTimeout);
  }, [attempt, consumeOutcome]);

  const finish = () => {
    if (!recorded.current) {
      recorded.current = true;
      if (mode === 'out') recordCheckOut(); else recordCheckIn();
    }
    router.replace(mode === 'out' ? '/checkout-success' : '/checkin-success');
  };

  const steps = [
    { label: 'Detecting face', state: step > 0 ? 'done' : 'active' },
    { label: 'Matching with your profile', state: step > 1 ? 'done' : step === 1 ? 'active' : 'pending' },
    { label: 'Confirming liveness', state: step > 2 || phase !== 'verifying' ? 'done' : step === 2 ? 'active' : 'pending' },
  ];
  if (phase === 'mismatch') { steps[1].state = 'error'; steps[2].state = 'pending'; }

  return (
    <Screen
      header={<Header title="Face verification" subtitle="Step 3 of 3 · Verify" showBack={phase !== 'verifying'} />}
      footer={
        phase === 'match' ? <Button title={mode === 'out' ? 'Confirm check-out' : 'Confirm check-in'} icon="checkmark-outline" onPress={finish} />
          : phase === 'mismatch' ? (<><Button title="Retake selfie" icon="camera-outline" onPress={() => router.replace(`/selfie?mode=${mode}`)} /><Button title="Verify again" variant="secondary" onPress={() => setAttempt((a) => a + 1)} /><Button title="Cancel" variant="ghost" onPress={() => router.dismissTo('/(tabs)')} /></>)
            : null
      }
    >
      {phase === 'verifying' ? (
        <View style={{ marginTop: spacing.huge }}>
          <AppText variant="h2" align="center" accessibilityLiveRegion="polite">Verifying your face</AppText>
          <AppText variant="small" align="center" style={{ marginTop: spacing.xs, marginBottom: spacing.xxl }}>Hold on, this will only take a few seconds.</AppText>
          <View style={{ alignSelf: 'center' }}><StepList steps={steps} /></View>
        </View>
      ) : null}

      {phase === 'match' ? (
        <View>
          <EmptyState icon="checkmark-circle-outline" tone="success" title="Face verified" message="Your selfie matches your registered profile." style={{ marginTop: spacing.xl }} />
          <Card padded={false}>
            <InfoRow label="Match confidence" value="98%" valueColor={colors.success} />
            <InfoRow label="Location" value={workLocation.name} />
            <InfoRow label="Liveness check" value="Passed" last />
          </Card>
        </View>
      ) : null}

      {phase === 'mismatch' ? (
        <View>
          <ErrorState
            icon="close-circle-outline"
            title="Face not recognised"
            message="We couldn't match your selfie to your registered face. Make sure you're in good light, without a mask or sunglasses, and try again."
            actionLabel={null}
            style={{ marginTop: spacing.xl }}
          />
          <Card padded={false}>
            <InfoRow label="Match confidence" value="41%" valueColor={colors.error} />
            <InfoRow label="Required" value="85% or higher" last />
          </Card>
        </View>
      ) : null}
    </Screen>
  );
}

