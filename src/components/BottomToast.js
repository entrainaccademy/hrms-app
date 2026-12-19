import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';
import AppText from './AppText';
import { radius, spacing } from '../theme';

const SHOW_MS = 2500;
const FADE_MS = 200;

// Simple confirmation pinned to the bottom of the screen: white text on black, no icon.
// Pass { id, message }; a new id shows it again. Fades out after 2.5 s, then calls onDone.
export default function BottomToast({ toast, onDone, offsetBottom = 0 }) {
  const [opacity] = useState(() => new Animated.Value(0));
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  const id = toast?.id;
  useEffect(() => {
    if (id == null) return undefined;
    opacity.setValue(0);
    const run = Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration: FADE_MS, useNativeDriver: true }),
      Animated.delay(SHOW_MS),
      Animated.timing(opacity, { toValue: 0, duration: FADE_MS, useNativeDriver: true }),
    ]);
    run.start(({ finished }) => { if (finished) done.current?.(); });
    return () => run.stop();
  }, [id, opacity]);

  if (!toast) return null;
  return (
    <Animated.View style={[styles.wrap, { bottom: spacing.xxl + offsetBottom, opacity }]} pointerEvents="none" accessibilityLiveRegion="polite">
      <AppText variant="small" color="#FFFFFF" style={styles.text}>{toast.message}</AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', alignSelf: 'center', maxWidth: '88%', zIndex: 30, elevation: 10, backgroundColor: '#000000', borderRadius: radius.md, paddingVertical: spacing.md, paddingHorizontal: spacing.xl },
  text: { textAlign: 'center' },
});
