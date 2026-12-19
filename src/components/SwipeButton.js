import { useEffect, useState } from 'react';
import { Animated, Dimensions, PanResponder, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import AppText from './AppText';
import Icon from './Icon';
import { colors } from '../theme';

const HEIGHT = 64;
const THUMB = 42;
const COMPLETE_AT = 0.8; // fraction of the travel the handle must pass; shorter swipes spring back
const PAD = (HEIGHT - THUMB) / 2; // equal gap above, below and at the start of the handle

// Icon with the font padding removed so it centres exactly inside its flex box (Android adds extra top padding).
const Glyph = ({ size, style, ...p }) => <Icon size={size} style={[{ lineHeight: size, includeFontPadding: false, textAlignVertical: 'center' }, style]} {...p} />;

// "Swipe To Punch" pill (see assets/ui.jpeg): a white round handle with » at the left, three fading arrows
// and the label. Drag the handle to the end to run `onComplete`. Used for both check-in and check-out.
//
// Touch handling notes (why it is built this way):
//  - The handle is a plain View positioned with `left`, so the touchable area always moves with what is drawn
//    (no animated transforms, which can leave the touch area behind on Android's new architecture).
//  - The gradient is only a non-interactive background; nothing else sits between the finger and the handle.
//  - The drag distance never depends on a measurement succeeding: it falls back to the screen width.
// Screen readers get a normal "activate" action instead of a drag.
export default function SwipeButton({ title, onComplete, disabled = false, loading = false, busyLabel, accessibilityLabel }) {
  const [width, setWidth] = useState(0);
  const [pos, setPos] = useState(0); // handle offset in px from the start
  const [x] = useState(() => new Animated.Value(0)); // only drives the snap-back / finish animations
  useEffect(() => {
    const id = x.addListener(({ value }) => setPos(value));
    return () => x.removeListener(id);
  }, [x]);

  const trackWidth = width > 0 ? width : Math.max(0, Dimensions.get('window').width - 40);
  const max = Math.max(0, trackWidth - THUMB - PAD * 2);
  // Latest values for the gesture handlers (kept current in an effect, never read while rendering)
  // `locked` is set the moment a swipe completes and only cleared when the handle is back at the start,
  // so a second swipe can never fire a second request (the effect below never touches it).
  const [live] = useState(() => ({ max: 0, done: null, off: false, locked: false, sawLoading: false }));
  useEffect(() => { Object.assign(live, { max, done: onComplete, off: disabled || loading }); });

  const [snapBack] = useState(() => () => Animated.spring(x, { toValue: 0, useNativeDriver: false, bounciness: 0 }).start(() => { live.locked = false; }));

  const [pan] = useState(() => PanResponder.create({
    // Capture phase too, so nothing underneath (parent views) can steal the drag.
    onStartShouldSetPanResponder: () => !live.off && !live.locked,
    onStartShouldSetPanResponderCapture: () => !live.off && !live.locked,
    onMoveShouldSetPanResponder: () => !live.off && !live.locked,
    onMoveShouldSetPanResponderCapture: () => !live.off && !live.locked,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => x.stopAnimation(), // a finger takes over from any running animation
    onPanResponderMove: (_, g) => x.setValue(Math.min(Math.max(0, -g.dx), live.max)),
    onPanResponderRelease: (_, g) => {
      const m = live.max;
      const travelled = Math.min(Math.max(0, -g.dx), m); // the handle slides right-to-left, so dx is negative
      if (m > 0 && travelled >= m * COMPLETE_AT && !live.off && !live.locked) {
        live.locked = true;
        Animated.timing(x, { toValue: m, duration: 80, useNativeDriver: false }).start(() => {
          live.done?.();
          // If the action never reports "loading" (e.g. it just opens another screen), bring the handle back.
          setTimeout(() => { if (!live.sawLoading) snapBack(); }, 1500);
        });
      } else {
        snapBack();
      }
    },
    onPanResponderTerminate: () => snapBack(),
  }));

  // The handle stays at the end while the action runs, and returns smoothly when it finishes (success or failure).
  useEffect(() => {
    if (loading) Object.assign(live, { sawLoading: true });
    else if (live.sawLoading) { Object.assign(live, { sawLoading: false }); snapBack(); }
  }, [loading, live, snapBack]);

  const hintOpacity = Math.max(0, 1 - pos / Math.max(1, max * 0.15));

  return (
    <View style={[styles.shadow, disabled && styles.off]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View testID="swipe-track" style={styles.track}>
        <LinearGradient colors={['#4A3025', '#7A5240']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} pointerEvents="none" />
        <View testID="swipe-hint" style={[styles.hint, { opacity: hintOpacity }]} pointerEvents="none">
          <Glyph name="chevron-back" size={16} color="rgba(255,255,255,0.85)" />
          <Glyph name="chevron-back" size={16} color="rgba(255,255,255,0.5)" style={styles.chev} />
          <Glyph name="chevron-back" size={16} color="rgba(255,255,255,0.28)" style={styles.chev} />
          <AppText testID="swipe-label" variant="bodyStrong" color={colors.onPrimary} style={styles.label}>{loading ? (busyLabel || 'Please wait…') : title}</AppText>
        </View>
        <View
          testID="swipe-thumb"
          style={[styles.thumb, { right: pos }]}
          hitSlop={{ top: PAD, bottom: PAD, left: PAD, right: PAD }}
          accessible
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel || title}
          accessibilityHint="Double tap to confirm"
          accessibilityState={{ disabled: disabled || loading, busy: loading }}
          accessibilityActions={[{ name: 'activate' }]}
          onAccessibilityAction={() => { if (!disabled && !loading) onComplete?.(); }}
          {...pan.panHandlers}
        >
          <View style={styles.thumbIcon}><Glyph name="chevron-back" size={18} color={colors.primary} />
          <Glyph name="chevron-back" size={18} color={colors.primary} style={styles.thumbChev} /></View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    borderRadius: HEIGHT / 2,
    shadowColor: colors.primary, shadowOpacity: 0.32, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 8,
  },
  track: { height: HEIGHT, borderRadius: HEIGHT / 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: PAD, overflow: 'hidden', backgroundColor: '#4A3025' },
  off: { opacity: 0.5 },
  hint: { ...StyleSheet.absoluteFillObject, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', paddingRight: PAD + THUMB + 14 },
  chev: { marginLeft: 4 },
  label: { marginLeft: 12, fontSize: 17, lineHeight: 22, includeFontPadding: false, textAlignVertical: 'center' },
  thumb: { width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: colors.card, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  thumbIcon: { width: THUMB, height: THUMB, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingLeft: 1 },
  thumbChev: { marginLeft: -10 },
});
