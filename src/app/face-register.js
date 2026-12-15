import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, Button, CameraFrame, CameraGate, Card, EmptyState, FrontCamera, Header, Icon, IconCircle, ProgressBar, Screen } from '../components';
import { colors, spacing } from '../theme';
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

// 5. First-time selfie setup. Live front camera; the practice photos are not stored or matched against anything.
export default function FaceRegister() {
  const { mode } = useLocalSearchParams();
  const { setFaceRegistered } = useApp();
  const [phase, setPhase] = useState('intro'); // intro | capture | done
  const [pose, setPose] = useState(0);
  const [flash, setFlash] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const cam = useRef(null);

  const capture = async () => {
    if (busy || !ready) return;
    setBusy(true);
    setError(null);
    try {
      await cam.current.capture({ practice: true });
      setFlash(true);
      setTimeout(() => setFlash(false), 140);
      if (pose >= POSES.length - 1) { setFaceRegistered(true); setPhase('done'); }
      else setPose((p) => p + 1);
    } catch (e) {
      setError(e.message || 'Could not take the photo. Please try again.');
    } finally {
      setBusy(false);
    }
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
          <AppText variant="h1" style={{ marginTop: spacing.xl }}>Set up your selfie</AppText>
          <AppText variant="small" style={{ marginTop: spacing.sm }}>
            Take three quick practice photos to get comfortable framing your face. They stay on this device and are not saved.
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
            <AppText variant="caption" style={{ flex: 1 }}>Your live selfie is sent to HR with each check-in and check-out as attendance proof.</AppText>
          </View>
        </View>
      ) : null}

      {phase === 'capture' ? (
        <CameraGate>
          <View style={{ gap: spacing.lg }}>
            <CameraFrame hint={POSES[pose].label} cameraSlot={<FrontCamera ref={cam} onReady={() => setReady(true)} onError={(m) => setError(`Couldn't start the camera. ${m}`)} />}>
              {flash ? <View style={styles.flash} pointerEvents="none" /> : null}
            </CameraFrame>
            <ProgressBar value={(pose / POSES.length) * 100} color={colors.secondary} />
            {error ? <AppText variant="caption" color={colors.error} align="center">{error}</AppText> : null}
            <View style={{ alignItems: 'center' }}>
              <Pressable onPress={capture} disabled={!ready || busy} accessibilityRole="button" accessibilityLabel={`Capture photo ${pose + 1}`} accessibilityState={{ disabled: !ready || busy }} style={[styles.shutterOuter, (!ready || busy) && { opacity: 0.4 }]}>
                <View style={styles.shutterInner} />
              </Pressable>
            </View>
          </View>
        </CameraGate>
      ) : null}

      {phase === 'done' ? (
        <EmptyState icon="checkmark-circle-outline" tone="success" title="You're all set" message="Your selfie is captured live at every check-in and check-out." style={{ marginTop: spacing.xxxl }} />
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
