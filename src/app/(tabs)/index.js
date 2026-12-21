import { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useFonts, Montserrat_500Medium } from '@expo-google-fonts/montserrat';
import { SELFIE_REQUIRED } from '../../config';
import { swipePunch, warmUpLocation } from '../../utils/swipePunch';
import { AppText, Icon, Screen, StatusBadge, SwipeButton, TopToast } from '../../components';
import { punchToastMessage, takePendingPunchToast } from '../../utils/punchToast';
import { colors, radius, spacing } from '../../theme';
import { useApp } from '../../context/AppContext';
import { formatTime } from '../../utils/date';

const pad = (n) => String(n).padStart(2, '0');
const greeting = (d) => { const h = d.getHours(); return h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening'; };

// Hours worked today as HH:MM plus live seconds (stops at check-out)
const worked = (checkIn, checkOut, now) => {
  if (!checkIn) return { hm: '00:00', sec: '00' };
  const secs = Math.max(0, Math.floor(((checkOut || now).getTime() - checkIn.getTime()) / 1000));
  return { hm: `${pad(Math.floor(secs / 3600))}:${pad(Math.floor((secs % 3600) / 60))}`, sec: pad(secs % 60) };
};

function TimeRow({ icon, tint, label, value, last }) {
  return (
    <View style={[styles.timeRow, !last && { marginBottom: spacing.md }]}>
      <View style={styles.tile}><Icon name={icon} size={18} color={colors.primary} /></View>
      <AppText variant="bodyStrong" style={[styles.rowText, { flex: 1 }]}>{label}</AppText>
      <AppText variant="bodyStrong" style={styles.rowText}>{value}</AppText>
    </View>
  );
}

function ActivityRow({ icon, tone, label, value, badge, last }) {
  const bg = tone === 'error' ? colors.errorSoft : colors.successSoft;
  const fg = tone === 'error' ? colors.error : colors.success;
  return (
    <View style={[styles.actRow, !last && styles.actDivider]}>
      <View style={[styles.actTile, { backgroundColor: bg }]}><Icon name={icon} size={16} color={fg} /></View>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <AppText variant="bodyStrong" style={styles.actText}>{label}</AppText>
        {badge ? <StatusBadge label={badge.label} tone={badge.tone} /> : null}
      </View>
      <AppText variant="bodyStrong" style={styles.actText}>{value}</AppText>
    </View>
  );
}

const ACCENT = '#FF8A24';
const CREAM = '#FAF6F2';
const WAVE_H = 56;
const dateLine = (d) => `${d.toLocaleDateString('en-GB', { weekday: 'short' })}, ${d.getDate()} ${d.toLocaleDateString('en-GB', { month: 'short' })} ${d.getFullYear()}`;

// Warm brown top section: logo + bell, greeting, date pill,
// and an asymmetric SVG wave that blends into the cream page.
function HomeTop({ now, name, unreadCount }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [fontsLoaded] = useFonts({ Montserrat_500Medium });
  return (
    <View>
    <LinearGradient colors={['#80451F', '#663619', '#49230F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, { paddingTop: insets.top + spacing.md, minHeight: 240 + insets.top }]}>
      <View style={styles.top}>
        <Image source={require('../../../assets/mireva text logo.png')} style={styles.logo} resizeMode="contain" accessibilityLabel="Mireva" />
        <Pressable onPress={() => router.push('/notifications')} accessibilityRole="button" accessibilityLabel={`Notifications, ${unreadCount} unread`} style={({ pressed }) => [styles.bell, pressed && { opacity: 0.8 }]}>
          <Icon name="notifications-outline" size={24} color="#3A2112" />
          {unreadCount ? <View style={styles.dot} /> : null}
        </Pressable>
      </View>
      <View style={styles.greetRow} accessible accessibilityLabel={`${greeting(now)}, ${name}. Today is ${dateLine(now)}`}>
        <View style={{ flex: 1 }}>
          <AppText style={styles.hello}>{greeting(now)},</AppText>
          <AppText numberOfLines={1} style={[styles.who, fontsLoaded && styles.whoFont]}>{name}</AppText>
        </View>
        <View style={styles.datePill}>
          <Icon name="calendar-outline" size={18} color="#FFFFFF" />
          <AppText variant="smallStrong" color="#FFFFFF">{dateLine(now)}</AppText>
          <Icon name="chevron-down-outline" size={16} color="#FFFFFF" />
        </View>
      </View>
    </LinearGradient>
    {/* Wave sits outside the padded gradient, full screen width, same colour as the page */}
    <Svg width={width} height={WAVE_H} viewBox="0 0 390 56" preserveAspectRatio="none" style={styles.wave} pointerEvents="none">
      <Path d="M-4 18 C 40 14, 90 48, 165 48 C 245 48, 275 8, 340 6 C 365 5, 384 12, 394 18 L394 60 L-4 60 Z" fill={CREAM} />
    </Svg>
    </View>
  );
}

// 3. Home dashboard
export default function Home() {
  const { user, today, todayRecord, attendanceStatus, applyPunch, attLoading, attLoaded, attError, refreshAttendance, unreadCount } = useApp();
  const insets = useSafeAreaInsets();
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Temporary top toast after a successful check-in / check-out (3 s, then gone; never persisted).
  const [toast, setToast] = useState(null);
  const showToast = useCallback((mode) => setToast({ id: Date.now(), message: punchToastMessage(mode) }), []);
  // The selfie flow (when enabled) returns to Home and leaves its result here; it is read once.
  useFocusEffect(useCallback(() => {
    const m = takePendingPunchToast();
    if (m) showToast(m);
  }, [showToast]));

  const initialLoading = attLoading && !attLoaded;
  const time = worked(today.checkIn, today.checkOut, now);

  // Swipe-only attendance (no location / selfie / submit pages unless EXPO_PUBLIC_SELFIE_REQUIRED=on).
  const [punching, setPunching] = useState(false);
  const [phase, setPhase] = useState('locating'); // locating | sending
  useEffect(() => { warmUpLocation(); }, []);
  const [punchError, setPunchError] = useState(null);
  const [busy] = useState(() => ({ on: false })); // hard lock against a second request while one is running
  const swipe = async (mode) => {
    if (SELFIE_REQUIRED) { router.push(`/location-check?mode=${mode}`); return; }
    if (busy.on) return;
    Object.assign(busy, { on: true });
    setPunching(true);
    setPunchError(null);
    try {
      applyPunch(await swipePunch(mode, setPhase)); // updates today's times and working hours straight away
      showToast(mode);
    } catch (e) {
      if (e.status === 401) return; // session ended; the auth guard takes over
      setPunchError({ title: e.title || "Couldn't record attendance", message: e.message });
      if (e.kind === 'conflict' || e.kind === 'network') refreshAttendance();
    } finally {
      Object.assign(busy, { on: false });
      setPunching(false);
    }
  };

  const action = attendanceStatus === 'not_checked_in'
    ? { title: 'Swipe To Punch', label: 'Check In', onPress: () => swipe('in') }
    : attendanceStatus === 'checked_in'
      ? { title: 'Swipe To Punch', label: 'Check Out', onPress: () => swipe('out') }
      : { title: 'Attendance completed for today', disabled: true };

  return (
    <Screen
      edges={[]}
      backgroundColor={CREAM}
      statusBarStyle="light"
      header={<><HomeTop now={now} name={user.name} unreadCount={unreadCount} /><TopToast toast={toast} onDone={() => setToast(null)} offsetTop={insets.top} /></>}
      footerStyle={styles.swipeFooter}
      footer={(punchError || !action.disabled) ? (<>{punchError ? (
        <View style={[styles.banner, { marginBottom: spacing.sm }]} accessibilityLiveRegion="assertive">
          <Icon name="alert-circle-outline" size={16} color={colors.error} />
          <AppText variant="caption" color={colors.error} style={{ flex: 1 }}><AppText variant="caption" color={colors.error} style={{ fontWeight: '700' }}>{punchError.title}. </AppText>{punchError.message}</AppText>
        </View>
      ) : null}{action.disabled ? null : (
        <SwipeButton title={action.title} accessibilityLabel={action.label} loading={initialLoading || punching} busyLabel={punching ? (phase === 'locating' ? 'Getting location…' : action.label === 'Check Out' ? 'Checking out…' : 'Checking in…') : undefined} disabled={!!attError && !attLoaded} onComplete={action.onPress} />
      )}</>) : null}
    >
      {/* Working hours */}
      <View style={styles.hours} accessibilityLabel={`Hours worked today ${time.hm}`}>
        <View style={styles.hoursHead}>
          <Icon name="timer-outline" size={16} color={colors.textMuted} />
          <AppText variant="overline" color={colors.textMuted}>Working hours</AppText>
        </View>
        <View style={styles.bigRow}>
          <AppText style={styles.big}>{time.hm}</AppText>
          <AppText style={styles.bigSec}>{`:${time.sec}`}</AppText>
          <View style={styles.hint}><Icon name="trending-up-outline" size={16} color={colors.textMuted} /><AppText variant="small" color={colors.textMuted}>Hours worked today</AppText></View>
        </View>
        <View style={styles.rule} />
        <TimeRow icon="log-in-outline" label="Check In" value={formatTime(today.checkIn)} />
        <TimeRow icon="log-out-outline" label="Check Out" value={formatTime(today.checkOut)} />
        <TimeRow icon="time-outline" label="Shift Timing" value={user.shift ? user.shift.label : '—'} last />
        {/* Workplace row hidden
        {todayRecord?.workplaceName ? <TimeRow icon="location-outline" label="Workplace" value={todayRecord.workplaceName} last /> : null}
        */}
      </View>

      {/* Today's activity */}
      <View style={styles.actHead}>
        <View style={styles.actHeadTile}><Icon name="pulse-outline" size={15} color={colors.primary} /></View>
        <AppText variant="bodyStrong" numberOfLines={1} style={{ flex: 1, fontSize: 13, lineHeight: 18, fontWeight: '500' }}>Today’s activity</AppText>
      </View>
      {attError ? (
        <View style={styles.banner} accessibilityLiveRegion="polite">
          <Icon name="alert-circle-outline" size={16} color={colors.error} />
          <AppText variant="caption" color={colors.error} style={{ flex: 1 }}>{attError}</AppText>
          <Pressable onPress={refreshAttendance} hitSlop={10} accessibilityRole="button" accessibilityLabel="Retry loading attendance">
            <AppText variant="smallStrong" color={colors.secondary}>Retry</AppText>
          </Pressable>
        </View>
      ) : null}
      <View style={styles.actCard}>
        {initialLoading ? (
          <AppText variant="small" style={styles.empty}>Loading…</AppText>
        ) : !today.checkIn ? (
          <AppText variant="small" style={styles.empty}>No activity yet today</AppText>
        ) : (
          <>
            <ActivityRow icon="log-in-outline" label="Check In" value={formatTime(today.checkIn)} badge={todayRecord?.isLate ? { label: 'Late', tone: 'warning' } : null} last={!today.checkOut} />
            {today.checkOut ? <ActivityRow icon="log-out-outline" tone="error" label="Check Out" value={formatTime(today.checkOut)} last /> : null}
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  swipeFooter: { borderTopWidth: 0, backgroundColor: 'transparent', paddingTop: spacing.sm, paddingBottom: spacing.md },
  hero: { minHeight: 250, paddingHorizontal: 20, paddingBottom: 70, overflow: 'hidden' },
  wave: { position: 'absolute', left: 0, right: 0, bottom: -1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logo: { width: 150, height: 36, tintColor: '#FFFFFF', marginLeft: -2 },
  bell: { width: 50, height: 50, borderRadius: 16, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 5 },
  dot: { position: 'absolute', top: 11, right: 12, width: 10, height: 10, borderRadius: 5, backgroundColor: ACCENT, borderWidth: 1.5, borderColor: '#FFFFFF' },
  greetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, marginTop: spacing.xl },
  hello: { fontSize: 17, lineHeight: 24, color: '#F5E7DC' },
  who: { fontSize: 18, lineHeight: 24, fontWeight: '600', color: '#FFFFFF' },
  whoFont: { fontFamily: 'Montserrat_500Medium', fontWeight: 'normal', fontSize: 17, lineHeight: 24, letterSpacing: 0.3 },
  datePill: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: 'rgba(214,160,110,0.28)', borderRadius: 999, paddingVertical: spacing.sm + 2, paddingHorizontal: spacing.md },
  hours: { marginTop: spacing.lg, backgroundColor: colors.infoSoft, borderWidth: 1, borderColor: colors.border, borderRadius: 24, padding: spacing.xl, overflow: 'hidden' },
  hoursHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  bigRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: spacing.sm, flexWrap: 'wrap' },
  big: { fontSize: 46, lineHeight: 54, fontWeight: '600', color: colors.primary, fontVariant: ['tabular-nums'] },
  bigSec: { fontSize: 18, lineHeight: 26, fontWeight: '500', color: colors.primary, marginLeft: 2, marginRight: spacing.md, fontVariant: ['tabular-nums'] },
  hint: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, alignSelf: 'center' },
  rule: { height: 1, backgroundColor: colors.borderStrong, marginVertical: spacing.lg },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  rowText: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  tile: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  actHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg, marginBottom: spacing.sm },
  actHeadTile: { width: 28, height: 28, borderRadius: 8, backgroundColor: colors.secondarySoft ?? '#EFE6DF', alignItems: 'center', justifyContent: 'center' },
  actCard: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md },
  actText: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  actRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm + 2 },
  actDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  actTile: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  empty: { paddingVertical: spacing.xl, textAlign: 'center' },
  banner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.errorSoft, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  done: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, height: 44, borderRadius: 22, backgroundColor: colors.successSoft },
});
