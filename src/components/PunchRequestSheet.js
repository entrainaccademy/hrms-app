import { useRef, useState } from 'react';
import { Animated, Dimensions, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, Vibration, View } from 'react-native';
import AppText from './AppText';
import Button from './Button';
import Icon from './Icon';
import { colors, radius, spacing } from '../theme';

const pad = (n) => String(n).padStart(2, '0');
const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const label = (t) => `${pad(t.h)}:${pad(t.m)} ${t.ap}`;

const ITEM_H = 40;
const ROWS = 5; // visible rows; the middle one is the selected row

// A tiny buzz on every row that passes the selection band. (Android only: iOS ignores the duration.)
const tick = () => { if (Platform.OS === 'android') Vibration.vibrate(8); };

// iOS-style wheel: rows bend away like a drum (rotate, shrink and fade with distance from the band), scroll snaps
// to a row, and the row under the band is the value.
function Wheel({ items, index, onChange, format, flex = 1 }) {
  const ref = useRef(null);
  const [scrollY] = useState(() => new Animated.Value(index * ITEM_H));
  const [cur, setCur] = useState(index);
  const [live] = useState(() => ({ last: index })); // latest settled row (a plain object, so the scroll listener can read it)
  const move = (y) => {
    const i = Math.min(items.length - 1, Math.max(0, Math.round(y / ITEM_H)));
    if (i !== live.last) { Object.assign(live, { last: i }); setCur(i); tick(); }
    return i;
  };
  const settle = (y) => onChange(items[move(y)]);
  const [onScroll] = useState(() => Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
    useNativeDriver: true,
    listener: (e) => move(e.nativeEvent.contentOffset.y),
  }));
  return (
    <Animated.ScrollView
      ref={ref}
      style={{ flex, height: ITEM_H * ROWS }}
      contentContainerStyle={{ paddingVertical: ITEM_H * ((ROWS - 1) / 2) }}
      contentOffset={{ x: 0, y: index * ITEM_H }}
      showsVerticalScrollIndicator={false}
      snapToInterval={ITEM_H}
      decelerationRate="fast"
      scrollEventThrottle={16}
      onScroll={onScroll}
      onMomentumScrollEnd={(e) => settle(e.nativeEvent.contentOffset.y)}
      onScrollEndDrag={(e) => { if (Math.abs(e.nativeEvent.velocity?.y || 0) < 0.1) settle(e.nativeEvent.contentOffset.y); }}
      nestedScrollEnabled
    >
      {items.map((it, i) => {
        const at = (k) => (i + k) * ITEM_H;
        const input = [at(-2), at(-1), at(0), at(1), at(2)];
        const style = {
          opacity: scrollY.interpolate({ inputRange: input, outputRange: [0.3, 0.65, 1, 0.65, 0.3], extrapolate: 'clamp' }),
          transform: [
            { perspective: 500 },
            { rotateX: scrollY.interpolate({ inputRange: input, outputRange: ['55deg', '28deg', '0deg', '-28deg', '-55deg'], extrapolate: 'clamp' }) },
            { scale: scrollY.interpolate({ inputRange: input, outputRange: [0.8, 0.92, 1, 0.92, 0.8], extrapolate: 'clamp' }) },
          ],
        };
        return (
          <Pressable key={String(it)} onPress={() => ref.current?.scrollTo({ y: i * ITEM_H, animated: true })} accessibilityRole="button" accessibilityState={{ selected: i === cur }} style={styles.wheelItem}>
            <Animated.View style={style}>
              <AppText style={[styles.wheelText, i === cur ? styles.wheelOn : { color: colors.textMuted }]}>{format ? format(it) : String(it)}</AppText>
            </Animated.View>
          </Pressable>
        );
      })}
    </Animated.ScrollView>
  );
}

// "Add Time" sheet (opens over the form): date, hour, minute and AM/PM wheels with Cancel / Apply.
function TimeSheet({ initial, dateText, isToday, onCancel, onApply }) {
  const [t, setT] = useState(initial || { h: 12, m: 0, ap: 'AM' });
  return (
    <Pressable style={[StyleSheet.absoluteFill, styles.timeBackdrop]} onPress={onCancel} accessibilityLabel="Close">
      <Pressable style={styles.timeSheet} onPress={() => {}} accessibilityViewIsModal>
        <View style={styles.grab} />
        <View style={styles.head}>
          <AppText variant="h3" style={{ flex: 1, fontSize: 16 }}>Add Time</AppText>
          <Pressable onPress={onCancel} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close" style={styles.close}>
            <Icon name="close-outline" size={20} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.wheels}>
          <View style={styles.band} pointerEvents="none" />
          <View style={[styles.dateCol, { height: ITEM_H * ROWS }]} pointerEvents="none">
            <AppText style={[styles.wheelText, styles.wheelOn]}>{dateText}</AppText>
            {isToday ? <AppText style={[styles.wheelText, { color: colors.placeholder }]}>Today</AppText> : null}
          </View>
          <Wheel items={HOURS} index={HOURS.indexOf(t.h)} format={String} onChange={(h) => setT((x) => ({ ...x, h }))} />
          <Wheel items={MINUTES} index={t.m} format={pad} onChange={(m) => setT((x) => ({ ...x, m }))} />
          <Wheel items={['AM', 'PM']} index={t.ap === 'PM' ? 1 : 0} onChange={(ap) => setT((x) => ({ ...x, ap }))} />
        </View>

        <View style={styles.actions}>
          <View style={{ flex: 1 }}><Button title="Cancel" variant="secondary" onPress={onCancel} /></View>
          <View style={{ flex: 1 }}><Button title="Apply" onPress={() => onApply(t)} /></View>
        </View>
      </Pressable>
    </Pressable>
  );
}

// "Add New Time" bottom sheet (attendance request for one punch). The parent sends it through `onSubmit`.
function SheetBody({ onClose, dateLabel, dateText, isToday, defaultType, onSubmit }) {
  const [type, setType] = useState(defaultType || 'in'); // 'in' = check-in, 'out' = check-out
  const [time, setTime] = useState(null); // { h: 1-12, m: 0-59, ap: 'AM' | 'PM' }
  const [open, setOpen] = useState(false); // time list expanded
  const [reason, setReason] = useState('');
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  const ready = !!time && reason.trim().length >= 5;
  // `onSubmit({ time, reason })` sends the request; it throws with a readable message when it fails.
  const submit = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      await onSubmit({ type, time, reason: reason.trim() });
    } catch (e) {
      if (e.status !== 401) setNotice(e.message || 'Could not send your request. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.kav}>
          <Pressable style={styles.sheet} onPress={() => {}} accessibilityViewIsModal>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} bounces={false} style={styles.scroll}>
              <View style={styles.grab} />
              <View style={styles.head}>
                <AppText variant="h2" style={{ flex: 1 }}>Add New Time</AppText>
                <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close" style={styles.close}>
                  <Icon name="close-outline" size={20} color={colors.text} />
                </Pressable>
              </View>
              {dateLabel ? <AppText variant="small" style={{ marginTop: spacing.xs }}>{dateLabel}</AppText> : null}

              <AppText variant="smallStrong" style={styles.label}>Punch Type <AppText variant="smallStrong" color={colors.error}>*</AppText></AppText>
              <View style={styles.types} accessibilityRole="radiogroup">
                {[['in', 'Check In', 'log-in-outline'], ['out', 'Check Out', 'log-out-outline']].map(([k, l, ic]) => {
                  const on = type === k;
                  return (
                    <Pressable key={k} onPress={() => { setType(k); setNotice(null); }} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={l} style={[styles.typeBtn, on && styles.typeOn]}>
                      <Icon name={ic} size={18} color={on ? colors.onPrimary : colors.primary} />
                      <AppText variant="smallStrong" color={on ? colors.onPrimary : colors.primary}>{l}</AppText>
                    </Pressable>
                  );
                })}
              </View>

              <AppText variant="smallStrong" style={styles.label}>Punch Time <AppText variant="smallStrong" color={colors.error}>*</AppText></AppText>
              <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`Punch time: ${time ? label(time) : 'not selected'}`} style={styles.field}>
                <Icon name="time-outline" size={22} color={colors.primary} />
                <AppText variant="body" color={time ? colors.text : colors.placeholder} style={{ flex: 1 }}>{time ? label(time) : 'Add Time'}</AppText>
                <Icon name="chevron-down-outline" size={18} color={colors.textMuted} />
              </Pressable>
              <View style={styles.apply}>
                <AppText variant="overline">Applying to</AppText>
                <View style={styles.who}>
                  <View style={styles.avatar}><AppText variant="bodyStrong" color={colors.primary}>Y</AppText></View>
                  <View style={{ flex: 1 }}>
                    <AppText variant="bodyStrong">Your admin</AppText>
                    <AppText variant="small">Reviewed and approved by HR</AppText>
                  </View>
                </View>
              </View>

              <AppText variant="smallStrong" style={styles.label}>Mention Reason <AppText variant="smallStrong" color={colors.error}>*</AppText></AppText>
              <TextInput
                style={styles.input}
                placeholder="Write your reason"
                placeholderTextColor={colors.placeholder}
                value={reason}
                onChangeText={(t) => { setReason(t); setNotice(null); }}
                maxLength={500}
                accessibilityLabel="Reason"
                maxFontSizeMultiplier={1.35}
              />

              {notice ? (
                <View style={styles.notice} accessibilityLiveRegion="polite">
                  <Icon name="information-circle-outline" size={18} color={colors.warning} />
                  <AppText variant="caption" color={colors.warning} style={{ flex: 1 }}>{notice}</AppText>
                </View>
              ) : null}

            </ScrollView>
            <View style={styles.actions}>
              <View style={{ flex: 1 }}><Button title="Cancel" variant="secondary" onPress={onClose} /></View>
              <View style={{ flex: 1 }}><Button title="Add Punch Time" disabled={!ready} loading={busy} onPress={submit} /></View>
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
      {open ? <TimeSheet initial={time} dateText={dateText} isToday={isToday} onCancel={() => setOpen(false)} onApply={(t) => { setTime(t); setOpen(false); setNotice(null); }} /> : null}
    </>
  );
}

// The body is only mounted while the sheet is open, so every opening starts with an empty form.
export default function PunchRequestSheet({ visible, onClose, dateLabel, dateText, isToday, defaultType, onSubmit }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      {visible ? <SheetBody onClose={onClose} dateLabel={dateLabel} dateText={dateText} isToday={isToday} defaultType={defaultType} onSubmit={onSubmit} /> : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  kav: { width: '100%', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: 520, maxHeight: Dimensions.get('window').height * 0.9, backgroundColor: colors.card, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, paddingHorizontal: spacing.xl, paddingBottom: spacing.xxl },
  scroll: { flexShrink: 1 },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, marginTop: spacing.md, marginBottom: spacing.lg },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  close: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.neutralSoft, alignItems: 'center', justifyContent: 'center' },
  label: { marginTop: spacing.xl, marginBottom: spacing.sm },
  types: { flexDirection: 'row', gap: spacing.md },
  typeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, minHeight: 48, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.lg, backgroundColor: colors.card },
  typeOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  field: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 52, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, backgroundColor: colors.card, paddingHorizontal: spacing.md },
  timeBackdrop: { backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end', alignItems: 'center' },
  timeSheet: { width: '100%', maxWidth: 520, backgroundColor: colors.card, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, paddingHorizontal: spacing.xl, paddingBottom: spacing.xxl },
  wheels: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.lg, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: radius.xl, paddingHorizontal: spacing.sm, overflow: 'hidden' },
  band: { position: 'absolute', left: spacing.sm, right: spacing.sm, top: ITEM_H * ((ROWS - 1) / 2), height: ITEM_H, backgroundColor: colors.neutralSoft, borderRadius: radius.md },
  dateCol: { flex: 1.6, justifyContent: 'center', alignItems: 'center', paddingTop: ITEM_H * 0.5 },
  wheelItem: { height: ITEM_H, alignItems: 'center', justifyContent: 'center' },
  wheelText: { fontSize: 15, lineHeight: 20, color: colors.text, textAlign: 'center' },
  wheelOn: { fontSize: 17, lineHeight: 22, fontWeight: '500', color: colors.text },
  apply: { marginTop: spacing.lg, backgroundColor: colors.neutralSoft, borderRadius: radius.lg, padding: spacing.lg },
  who: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.md },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.infoSoft, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 52, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, backgroundColor: colors.card, paddingHorizontal: spacing.lg, fontSize: 16, color: colors.text },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, backgroundColor: colors.warningSoft, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.lg },
  actions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
});
