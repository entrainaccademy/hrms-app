import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import AppText from './AppText';
import Icon from './Icon';
import { colors, layout, spacing } from '../theme';

export const goBack = (fallback = '/(tabs)') => {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
};

// Stack-screen header (back button + title) or, with `large`, a tab-screen title.
export default function Header({ title, subtitle, showBack = true, onBack, right, large = false }) {
  return (
    <View style={[styles.wrap, large && styles.wrapLarge]}>
      {showBack && !large ? (
        <Pressable
          onPress={onBack || (() => goBack())}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed && { opacity: 0.6 }]}
        >
          <Icon name="chevron-back-outline" size={24} color={colors.text} />
        </Pressable>
      ) : null}
      <View style={styles.titleWrap}>
        <AppText variant={large ? 'h1' : 'h3'} numberOfLines={1} accessibilityRole="header">{title}</AppText>
        {subtitle ? <AppText variant="small" numberOfLines={1}>{subtitle}</AppText> : null}
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

export function HeaderIconButton({ name, onPress, label, badge }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.6 }]}
    >
      <Icon name={name} size={22} color={colors.text} />
      {badge ? (
        <View style={styles.badge}><AppText variant="caption" color={colors.onPrimary} style={styles.badgeText}>{badge > 9 ? '9+' : badge}</AppText></View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row', alignItems: 'center', minHeight: 56,
    paddingHorizontal: layout.screenPadding - 4, paddingVertical: spacing.sm, gap: spacing.sm,
    backgroundColor: colors.background,
  },
  wrapLarge: { paddingHorizontal: layout.screenPadding, paddingTop: spacing.md },
  back: { width: layout.touchTarget - 4, height: layout.touchTarget - 4, alignItems: 'center', justifyContent: 'center' },
  titleWrap: { flex: 1 },
  right: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  iconBtn: {
    width: layout.touchTarget, height: layout.touchTarget, borderRadius: layout.touchTarget / 2,
    alignItems: 'center', justifyContent: 'center',
  },
  badge: {
    position: 'absolute', top: 6, right: 4, minWidth: 18, height: 18, borderRadius: 9,
    backgroundColor: colors.error, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
  },
  badgeText: { fontSize: 11, lineHeight: 14, fontWeight: '700' },
});
