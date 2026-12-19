import { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SELFIE_REQUIRED } from '../../config';
import { swipePunch, warmUpLocation } from '../../utils/swipePunch';
import { AppText, HeaderIconButton, Icon, Screen, StatusBadge, SwipeButton, TopToast } from '../../components';
import { punchToastMessage, takePendingPunchToast } from '../../utils/punchToast';
import { colors, radius, spacing } from '../../theme';
import { useApp } from '../../context/AppContext';
import { formatLongDate, formatTime } from '../../utils/date';

const pad = (n) => String(n).padStart(2, '0');
const shortDate = (d) => formatLongDate(d).replace(/^(\w{3})\w*/, '$1'); // e.g. Wed, 16 December 2026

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

// 3. Home dashboard
export default function Home() {
  const { user, today, todayRecord, attendanceStatus, applyPunch, attLoading, attLoaded, attError, refreshAttendance, unreadCount } = useApp();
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
      edges={['top']}
      header={<TopToast toast={toast} onDone={() => setToast(null)} />}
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
      <View style={styles.top}>
        <Image source={require('../../../assets/mireva text logo.png')} style={styles.logo} resizeMode="contain" accessibilityLabel="Mireva" />
        <View style={styles.bell}>
          <HeaderIconButton name="notifications-outline" label={`Notifications, ${unreadCount} unread`} badge={unreadCount} onPress={() => router.push('/notifications')} />
        </View>
      </View>

      <AppText variant="small" color={colors.textMuted}>Welcome back</AppText>
      <AppText variant="h2" numberOfLines={1} style={styles.name}>{user.name}</AppText>

      <View style={styles.datePill} accessibilityLabel={`Today is ${shortDate(now)}`}>
        <Icon name="calendar-outline" size={20} color={colors.primary} />
        <AppText variant="bodyStrong">{shortDate(now)}</AppText>
      </View>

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
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.lg },
  logo: { width: 140, height: 32, marginLeft: -2 },
  bell: { width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  name: { fontSize: 16, lineHeight: 22, textTransform: 'uppercase', letterSpacing: 0.3, marginTop: 2 },
  datePill: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, alignSelf: 'flex-start', marginTop: spacing.lg, backgroundColor: colors.card, borderRadius: radius.full ?? 999, paddingVertical: spacing.sm + 2, paddingHorizontal: spacing.lg, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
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
