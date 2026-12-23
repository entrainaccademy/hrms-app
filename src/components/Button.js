import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import AppText from './AppText';
import Icon from './Icon';
import { colors, layout, radius, spacing } from '../theme';

const variants = {
  primary: { bg: colors.primary, fg: colors.onPrimary, border: colors.primary },
  secondary: { bg: colors.card, fg: colors.primary, border: colors.borderStrong },
  ghost: { bg: 'transparent', fg: colors.secondary, border: 'transparent' },
  danger: { bg: colors.card, fg: colors.error, border: colors.error },
  success: { bg: colors.success, fg: colors.onPrimary, border: colors.success },
  inverse: { bg: colors.card, fg: colors.primary, border: colors.card },
};

export default function Button({ title, onPress, variant = 'primary', icon, iconRight, loading = false, disabled = false, style, accessibilityHint }) {
  const v = variants[variant];
  const inactive = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: v.bg, borderColor: v.border },
        disabled && styles.disabled,
        pressed && !inactive && { opacity: 0.85 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <View style={styles.row}>
          {icon ? <Icon name={icon} size={20} color={v.fg} /> : null}
          <AppText variant="button" color={v.fg}>{title}</AppText>
          {iconRight ? <Icon name={iconRight} size={20} color={v.fg} /> : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: layout.buttonHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  disabled: { opacity: 0.45 },
});
