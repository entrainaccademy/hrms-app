import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import AppText from './AppText';
import Icon from './Icon';
import { colors, radius, spacing } from '../theme';

// const [snack, show] = useSnackbar();  ...  {snack}  ...  show('Saved')
export function useSnackbar() {
  const [msg, setMsg] = useState(null);
  const timer = useRef(null);
  const show = useCallback((text) => {
    setMsg(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(null), 2600);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  const element = msg ? (
    <View style={styles.wrap} pointerEvents="none" accessibilityLiveRegion="polite">
      <View style={styles.bar}>
        <Icon name="checkmark-circle-outline" size={20} color={colors.onPrimary} />
        <AppText variant="smallStrong" color={colors.onPrimary} style={{ flexShrink: 1 }}>{msg}</AppText>
      </View>
    </View>
  ) : null;
  return [element, show];
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: spacing.xl, right: spacing.xl, bottom: spacing.xxl, alignItems: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, maxWidth: 480 },
});
