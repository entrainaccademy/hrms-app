import { StyleSheet, View } from 'react-native';
import AppText from './AppText';
import { tones } from './tones';
import { radius, spacing } from '../theme';

export default function StatusBadge({ label, tone = 'neutral', style }) {
  const t = tones[tone] || tones.neutral;
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }, style]} accessible accessibilityLabel={`Status: ${label}`}>
      <View style={[styles.dot, { backgroundColor: t.fg }]} />
      <AppText variant="caption" color={t.fg} style={styles.text}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.sm - 2,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  text: { fontWeight: '500' },
});
