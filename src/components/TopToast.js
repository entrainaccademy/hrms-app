import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';
import AppText from './AppText';
import Icon from './Icon';
import { colors, radius, spacing } from '../theme';

const SHOW_MS = 3000; // total time on screen, including the slide-in and fade-out
const ANIM_MS = 240;

// Temporary success toast pinned to the top of the nearest positioned parent (below the status bar when that
// parent starts under it). Pass { id, message }; a new id shows it again. Slides down, fades out, then calls onDone.
const TONES = {
  success: { icon: 'checkmark-circle-outline', fg: colors.success, bg: colors.successSoft, border: '#BFE0D0' },
  error: { icon: 'close-circle-outline', fg: colors.error, bg: colors.errorSoft, border: '#EBCDCA' },
  info: { icon: 'notifications-outline', fg: colors.primary, bg: colors.infoSoft, border: colors.border },
};

export default function TopToast({ toast, onDone, offsetTop = 0 }) {
  const [y] = useState(() => new Animated.Value(-40));
  const [opacity] = useState(() => new Animated.Value(0));
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });

  const id = toast?.id;
  useEffect(() => {
    if (id == null) return undefined;
    y.setValue(-40);
    opacity.setValue(0);
    const run = Animated.sequence([
      Animated.parallel([
        Animated.timing(y, { toValue: 0, duration: ANIM_MS, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: ANIM_MS, useNativeDriver: true }),
      ]),
      Animated.delay(SHOW_MS - ANIM_MS * 2),
      Animated.timing(opacity, { toValue: 0, duration: ANIM_MS, useNativeDriver: true }),
    ]);
    run.start(({ finished }) => { if (finished) done.current?.(); });
    return () => run.stop();
  }, [id, y, opacity]);

  if (!toast) return null;
  const tone = TONES[toast.tone] || TONES.success;
  return (
    <Animated.View style={[styles.wrap, { top: spacing.sm + offsetTop, backgroundColor: tone.bg, borderColor: tone.border, opacity, transform: [{ translateY: y }] }]} pointerEvents="none" accessibilityLiveRegion="polite">
      <Icon name={tone.icon} size={18} color={tone.fg} />
      <AppText variant="bodyStrong" color={tone.fg} style={styles.text}>{toast.message}</AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute', top: spacing.sm, left: spacing.xl, right: spacing.xl, zIndex: 20, elevation: 8,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
    backgroundColor: colors.successSoft, borderRadius: radius.lg, paddingVertical: spacing.md, paddingHorizontal: spacing.lg,
    borderWidth: 1, borderColor: '#BFE0D0',
  },
  text: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
});
