import { ActivityIndicator, StyleSheet, View } from 'react-native';
import AppText from './AppText';
import Button from './Button';
import IconCircle from './IconCircle';
import { colors, spacing } from '../theme';

// Empty / error / success message block.
export function EmptyState({ icon = 'file-tray-outline', tone = 'neutral', title, message, actionLabel, onAction, secondaryLabel, onSecondary, style }) {
  return (
    <View style={[styles.wrap, style]} accessibilityLiveRegion="polite">
      <IconCircle name={icon} tone={tone} size={72} />
      <AppText variant="h2" align="center" style={styles.title}>{title}</AppText>
      {message ? <AppText variant="small" align="center" style={styles.message}>{message}</AppText> : null}
      {actionLabel ? <Button title={actionLabel} onPress={onAction} style={styles.btn} /> : null}
      {secondaryLabel ? <Button title={secondaryLabel} variant="ghost" onPress={onSecondary} /> : null}
    </View>
  );
}

export function ErrorState({ title = 'Something went wrong', message, actionLabel = 'Try again', onAction, secondaryLabel, onSecondary, icon = 'alert-circle-outline', style }) {
  return <EmptyState icon={icon} tone="error" title={title} message={message} actionLabel={actionLabel} onAction={onAction} secondaryLabel={secondaryLabel} onSecondary={onSecondary} style={style} />;
}

export function LoadingState({ label = 'Loading…', style }) {
  return (
    <View style={[styles.wrap, style]} accessibilityRole="progressbar" accessibilityLabel={label} accessibilityLiveRegion="polite">
      <ActivityIndicator size="large" color={colors.primary} />
      <AppText variant="small" align="center" style={styles.message}>{label}</AppText>
    </View>
  );
}

// Static placeholder bar for skeleton loading.
export function SkeletonBlock({ height = 16, width = '100%', style }) {
  return <View style={[{ height, width, borderRadius: 8, backgroundColor: colors.neutralSoft }, style]} />;
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xxxl, paddingHorizontal: spacing.xl },
  title: { marginTop: spacing.lg },
  message: { marginTop: spacing.sm, maxWidth: 320 },
  btn: { marginTop: spacing.xl, alignSelf: 'stretch' },
});
