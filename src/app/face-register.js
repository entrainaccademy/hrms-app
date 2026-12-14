import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, Button, CameraFrame, Card, EmptyState, Header, Icon, IconCircle, ProgressBar, Screen, StepList } from '../components';
import { colors, radius, spacing } from '../theme';
import { useApp } from '../context/AppContext';

const POSES = [
  { key: 'front', label: 'Look straight at the camera' },
  { key: 'left', label: 'Slowly turn your head to the left' },
  { key: 'right', label: 'Slowly turn your head to the right' },
];
const TIPS = [
  { icon: 'sunny-outline', text: 'Stand in a well-lit area, facing the light' },
  { icon: 'glasses-outline', text: 'Remove sunglasses, masks or caps' },
  { icon: 'scan-outline', text: 'Keep your face inside the oval guide' },
];

// 5. First-time face registration (simulated capture)
export default function FaceRegister() {
  const { mode } = useLocalSearchParams();
  const { setFaceRegistered } = useApp();
  const [phase, setPhase] = useState('intro'); // intro | capture | processing | done
  const [pose, setPose] = useState(0);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    if (phase !== 'processing') return undefined;
    const t = setTimeout(() => { setFaceRegistered(true); setPhase('done'); }, 2000);
    return () => clearTimeout(t);
  }, [phase, setFaceRegistered]);

  const capture = () => {
    setFlash(true);
    setTimeout(() => setFlash(false), 140);
    if (pose >= POSES.length - 1) setPhase('processing');
    else setPose((p) => p + 1);
  };

  const finish = () => (mode ? router.replace(`/selfie?mode=${mode}`) : router.back());

  return (
    <Screen
      header={<Header title="Face registration" subtitle={phase === 'capture' ? `Photo ${pose + 1} of ${POSES.length}` : 'One-time setup'} />}
      footer={
        phase === 'intro' ? <Button title="Start" icon="camera-outline" onPress={() => setPhase('capture')} />
          : phase === 'done' ? <Button title={mode ? 'Continue to selfie' : 'Done'} onPress={finish} />
            : null
      }
    >
      {phase === 'intro' ? (
        <View>
          <IconCircle name="scan-outline" size={72} style={{ marginTop: spacing.lg }} />
          <AppText variant="h1" style={{ marginTop: spacing.xl }}>Register your face</AppText>
          <AppText variant="small" style={{ marginTop: spacing.sm }}>
            We'll take three quick photos to create your secure face profile. You'll use it to verify every check-in and check-out.
          </AppText>
          <Card padded={false} style={{ marginTop: spacing.xl }}>
            {TIPS.map((t, i) => (
              <View key={t.text} style={[styles.tip, i < TIPS.length - 1 && styles.tipDivider]}>
                <Icon name={t.icon} size={22} color={colors.secondary} />
                <AppText variant="small" color={colors.text} style={{ flex: 1 }}>{t.text}</AppText>
              </View>
            ))}
          </Card>
          <View style={styles.privacy}>
            <Icon name="shield-checkmark-outline" size={20} color={colors.success} />
            <AppText variant="caption" style={{ flex: 1 }}>Your face data is used only for attendance verification.</AppText>
          </View>
        </View>
      ) : null}

      {phase === 'capture' ? (
        <View style={{ gap: spacing.lg }}>
          <CameraFrame hint={POSES[pose].label}>
            {flash ? <View style={styles.flash} pointerEvents="none" /> : null}
          </CameraFrame>
          <ProgressBar value={((pose) / POSES.length) * 100} color={colors.secondary} />
          <View style={{ alignItems: 'center' }}>
            <Pressable onPress={capture} accessibilityRole="button" accessibilityLabel={`Capture photo ${pose + 1}`} style={styles.shutterOuter}>
              <View style={styles.shutterInner} />
            </Pressable>
          </View>
        </View>
      ) : null}

      {phase === 'processing' ? (
        <View style={{ marginTop: spacing.huge }}>
          <AppText variant="h2" align="center" style={{ marginBottom: spacing.xl }}>Creating your face profile</AppText>
          <StepList steps={[
            { label: 'Photos captured', state: 'done' },
            { label: 'Checking image quality', state: 'done' },
            { label: 'Saving secure profile', state: 'active' },
          ]} />
        </View>
      ) : null}

      {phase === 'done' ? (
        <EmptyState icon="checkmark-circle-outline" tone="success" title="Face registered" message="Your face profile is ready. You can now check in with a quick selfie." style={{ marginTop: spacing.xxxl }} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tip: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  tipDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  privacy: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg },
  flash: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.7)' },
  shutterOuter: { width: 76, height: 76, borderRadius: 38, borderWidth: 3, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 58, height: 58, borderRadius: 29, backgroundColor: colors.primary },
});
