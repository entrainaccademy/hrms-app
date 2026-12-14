import { Pressable, StyleSheet, View } from 'react-native';
import AppText from './AppText';
import { colors, spacing } from '../theme';

export default function SectionHeader({ title, actionLabel, onAction, style }) {
  return (
    <View style={[styles.row, style]}>
      <AppText variant="h3" accessibilityRole="header">{title}</AppText>
      {actionLabel ? (
        <Pressable onPress={onAction} hitSlop={10} accessibilityRole="button" style={styles.action}>
          <AppText variant="smallStrong" color={colors.secondary}>{actionLabel}</AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.xxl, marginBottom: spacing.md },
  action: { minHeight: 32, justifyContent: 'center' },
});
