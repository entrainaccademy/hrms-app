import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, CameraFrame, CameraGate, FrontCamera, Header, Icon, Screen } from '../components';
import { colors, radius, spacing } from '../theme';
import { useApp } from '../context/AppContext';

// 6. Selfie attendance capture: live front camera only (no gallery access).
export default function Selfie() {
  const { mode = 'in' } = useLocalSearchParams();
  const { punchDraft, setPunchDraft } = useApp();
  const [flash, setFlash] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);
  const cam = useRef(null);

  // A selfie only makes sense after the location step.
  useEffect(() => {
    if (!punchDraft) router.replace('/(tabs)');
  }, [punchDraft]);

  const capture = async () => {
    if (busy || !ready) return;
    setBusy(true);
    setError(null);
    try {
      const selfie = await cam.current.capture();
      setFlash(true);
      setTimeout(() => setFlash(false), 140);
      setPunchDraft((d) => ({ ...d, selfie }));
      setTimeout(() => router.replace(`/verification?mode=${mode}`), 250);
    } catch (e) {
      setError(e.message || 'Could not take the photo. Please try again.');
      setBusy(false);
    }
  };

  const place = punchDraft?.workplace?.name;

  return (
    <Screen header={<Header title={mode === 'out' ? 'Check-out selfie' : 'Check-in selfie'} subtitle="Step 2 of 3 · Selfie" />}>
      <CameraGate>
        <CameraFrame hint="Position your face inside the oval and look at the camera" cameraSlot={<FrontCamera ref={cam} onReady={() => setReady(true)} onError={(m) => setError(`Couldn't start the camera. ${m}`)} />}>
          {flash ? <View style={styles.flash} pointerEvents="none" /> : null}
        </CameraFrame>
        <View style={styles.chips}>
          <View style={styles.chip}><Icon name="location-outline" size={16} color={colors.success} /><AppText variant="caption" color={colors.text}>{place || 'Location captured'}</AppText></View>
          <View style={styles.chip}><Icon name="sunny-outline" size={16} color={colors.secondary} /><AppText variant="caption" color={colors.text}>Good lighting</AppText></View>
        </View>
        {error ? <AppText variant="caption" color={colors.error} align="center" style={{ marginTop: spacing.md }}>{error}</AppText> : null}
        <View style={styles.shutterWrap}>
          <Pressable onPress={capture} disabled={!ready || busy} accessibilityRole="button" accessibilityLabel="Take selfie" accessibilityState={{ busy, disabled: !ready }} style={[styles.shutterOuter, (!ready || busy) && { opacity: 0.4 }]}>
            <View style={styles.shutterInner} />
          </Pressable>
          <AppText variant="small" style={{ marginTop: spacing.sm }}>{ready ? 'Tap to capture' : 'Starting camera…'}</AppText>
        </View>
      </CameraGate>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flash: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.75)' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center', marginTop: spacing.lg },
  chip: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill, paddingVertical: 6, paddingHorizontal: spacing.md },
  shutterWrap: { alignItems: 'center', marginTop: spacing.xl },
  shutterOuter: { width: 76, height: 76, borderRadius: 38, borderWidth: 3, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 58, height: 58, borderRadius: 29, backgroundColor: colors.primary },
});
