import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, Button, CameraFrame, Header, Icon, Screen } from '../components';
import { colors, radius, spacing } from '../theme';
import { workLocation } from '../data/mock';

// 6. Selfie attendance capture (mock viewfinder — no camera permission requested yet)
export default function Selfie() {
  const { mode = 'in' } = useLocalSearchParams();
  const [flash, setFlash] = useState(false);
  const [busy, setBusy] = useState(false);

  const capture = () => {
    if (busy) return;
    setBusy(true);
    setFlash(true);
    setTimeout(() => setFlash(false), 140);
    setTimeout(() => { router.replace(`/verification?mode=${mode}`); }, 350);
  };

  return (
    <Screen header={<Header title={mode === 'out' ? 'Check-out selfie' : 'Check-in selfie'} subtitle="Step 2 of 3 · Selfie" />}>
      <CameraFrame hint="Position your face inside the oval and look at the camera">
        {flash ? <View style={styles.flash} pointerEvents="none" /> : null}
      </CameraFrame>
      <View style={styles.chips}>
        <View style={styles.chip}><Icon name="location-outline" size={16} color={colors.success} /><AppText variant="caption" color={colors.text}>{workLocation.name}</AppText></View>
        <View style={styles.chip}><Icon name="sunny-outline" size={16} color={colors.secondary} /><AppText variant="caption" color={colors.text}>Good lighting</AppText></View>
      </View>
      <View style={styles.shutterWrap}>
        <Pressable onPress={capture} accessibilityRole="button" accessibilityLabel="Take selfie" accessibilityState={{ busy }} style={styles.shutterOuter}>
          <View style={styles.shutterInner} />
        </Pressable>
        <AppText variant="small" style={{ marginTop: spacing.sm }}>Tap to capture</AppText>
      </View>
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
