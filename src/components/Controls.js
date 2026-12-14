import { Pressable, StyleSheet, Switch, View } from 'react-native';
import AppText from './AppText';
import IconCircle from './IconCircle';
import { colors, layout, radius, spacing } from '../theme';

export function Chip({ label, selected, onPress, icon }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <AppText variant="smallStrong" color={selected ? colors.onPrimary : colors.text}>{label}</AppText>
    </Pressable>
  );
}

export function SwitchRow({ icon, title, subtitle, value, onValueChange, last }) {
  return (
    <View style={[styles.switchRow, !last && styles.divider]}>
      {icon ? <IconCircle name={icon} size={40} /> : null}
      <View style={{ flex: 1 }}>
        <AppText variant="bodyStrong">{title}</AppText>
        {subtitle ? <AppText variant="small">{subtitle}</AppText> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.borderStrong, true: colors.secondary }}
        thumbColor={colors.card}
        accessibilityLabel={title}
      />
    </View>
  );
}

export function ProgressBar({ value, color = colors.success }) {
  return (
    <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: value }}>
      <View style={[styles.fill, { width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40, paddingHorizontal: spacing.lg, borderRadius: radius.pill, borderWidth: 1,
    borderColor: colors.borderStrong, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center',
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: layout.touchTarget + 8, paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.neutralSoft, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
});
