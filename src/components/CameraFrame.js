import { StyleSheet, View } from 'react-native';
import AppText from './AppText';
import Icon from './Icon';
import { colors, radius, spacing } from '../theme';

// Viewfinder frame with the oval face guide. Pass a live camera as `cameraSlot`.
export default function CameraFrame({ hint, state = 'idle', cameraSlot, children }) {
  const ring = state === 'success' ? colors.success : state === 'error' ? colors.error : colors.onPrimary;
  return (
    <View style={styles.frame} accessibilityLabel={cameraSlot ? 'Live front camera preview' : 'Camera preview placeholder'}>
      {cameraSlot}
      <View style={[styles.oval, { borderColor: ring }]}>
        {cameraSlot ? null : <Icon name="person-outline" size={96} color="rgba(255,255,255,0.25)" />}
      </View>
      {hint ? (
        <View style={styles.hint}>
          <AppText variant="smallStrong" color={colors.onPrimary} align="center">{hint}</AppText>
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%', aspectRatio: 3 / 4, maxHeight: 460, backgroundColor: colors.camera, borderRadius: radius.xl,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  oval: { width: '66%', aspectRatio: 0.78, borderRadius: 999, borderWidth: 3, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  hint: { position: 'absolute', bottom: spacing.lg, left: spacing.lg, right: spacing.lg, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: radius.md, paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
});
