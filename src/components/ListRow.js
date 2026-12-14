import { Pressable, StyleSheet, View } from 'react-native';
import AppText from './AppText';
import Icon from './Icon';
import IconCircle from './IconCircle';
import { colors, layout, spacing } from '../theme';

export default function ListRow({ icon, tone = 'primary', title, subtitle, right, onPress, showChevron, last, titleColor }) {
  const chevron = showChevron ?? !!onPress;
  const content = (
    <View style={[styles.row, !last && styles.divider]}>
      {icon ? <IconCircle name={icon} tone={tone} size={40} /> : null}
      <View style={styles.text}>
        <AppText variant="bodyStrong" color={titleColor} numberOfLines={2}>{title}</AppText>
        {subtitle ? <AppText variant="small" numberOfLines={2}>{subtitle}</AppText> : null}
      </View>
      {right}
      {chevron ? <Icon name="chevron-forward-outline" size={20} color={colors.placeholder} /> : null}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} style={({ pressed }) => pressed && { backgroundColor: colors.background }}>
      {content}
    </Pressable>
  );
}

export function InfoRow({ label, value, last, valueColor }) {
  return (
    <View style={[styles.info, !last && styles.divider]}>
      <AppText variant="small" style={styles.infoLabel}>{label}</AppText>
      <AppText variant="smallStrong" color={valueColor} style={styles.infoValue}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: layout.touchTarget + 8, paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  text: { flex: 1 },
  info: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.lg, paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  infoLabel: { flexShrink: 0 },
  infoValue: { flex: 1, textAlign: 'right' },
});
