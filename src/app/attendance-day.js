import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { AppText, DatePickerModal, ErrorState, LoadingState, Header, Icon, PunchRequestSheet, Screen, StatusBadge, TopToast } from '../components';
import { colors, radius, spacing } from '../theme';
import { useApp } from '../context/AppContext';
import { dayRecord, weekStart } from '../utils/attendance';
import { formatLongDate, formatTime, parseISODate, startOfDay, toISODate } from '../utils/date';
import { createPunchRequest } from '../api/attendance';

const pad = (n) => String(n).padStart(2, '0');
const shortDate = (d) => formatLongDate(d).replace(/^(\w{3})\w*/, '$1'); // e.g. Wed, 16 December 2026

// HH:MM plus seconds for a day. Today, before check-out, it keeps counting.
const worked = (rec, now, isToday) => {
  if (!rec.checkIn) return { hm: '00:00', sec: '00' };
  const end = rec.checkOut || (isToday ? now : null);
  if (!end) return { hm: '00:00', sec: '00' };
  const secs = Math.max(0, Math.floor((end.getTime() - rec.checkIn.getTime()) / 1000));
  return { hm: `${pad(Math.floor(secs / 3600))}:${pad(Math.floor((secs % 3600) / 60))}`, sec: pad(secs % 60) };
};

function DetailRow({ label, value, last }) {
  return (
    <View style={[styles.detailRow, !last && { marginBottom: spacing.md }]}>
      <AppText variant="small" style={{ flex: 1 }}>{label}</AppText>
      <AppText variant="bodyStrong" style={styles.detailValue}>{value}</AppText>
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

// Details of one attendance day, opened from the Attendance calendar.
export default function AttendanceDay() {
  const { date: dateParam } = useLocalSearchParams();
  const { attMap, loadedWeeks, loadWeek, user } = useApp();
  const [now, setNow] = useState(new Date());
  const [date, setDate] = useState(() => (dateParam ? parseISODate(String(dateParam)) : startOfDay(new Date())));
  const [picker, setPicker] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [toast, setToast] = useState(null);
  const sendRequest = async ({ type, time, reason }) => {
    const h24 = (time.h % 12) + (time.ap === 'PM' ? 12 : 0);
    await createPunchRequest({ date: toISODate(date), type, time: `${pad(h24)}:${pad(time.m)}`, reason });
    setSheet(false);
    setToast({ id: Date.now(), message: 'Request sent to HR' });
  };

  // Punch in / punch out come from GET /api/attendance/me. The calendar already loaded its weeks; a date picked
  // here from another week is fetched on demand.
  const [loadErr, setLoadErr] = useState(null); // { key, message }
  const [retry, setRetry] = useState(0);
  const wkStart = weekStart(date);
  const wkKey = toISODate(wkStart);
  const future = startOfDay(wkStart) > startOfDay(now);
  const loaded = !!loadedWeeks[wkKey];
  useEffect(() => {
    if (future || loadedWeeks[wkKey]) return undefined;
    let alive = true;
    loadWeek(wkStart).catch((e) => { if (alive && e.status !== 401) setLoadErr({ key: wkKey, message: e.message }); });
    return () => { alive = false; };
  }, [wkKey, retry]); // eslint-disable-line react-hooks/exhaustive-deps
  const failed = !loaded && !future && loadErr?.key === wkKey ? loadErr.message : null;
  const loading = !loaded && !future && !failed;

  const isToday = startOfDay(date).getTime() === startOfDay(now).getTime();
  const rec = dayRecord(date, attMap, now);
  const live = isToday && rec.checkIn && !rec.checkOut;
  useEffect(() => {
    if (!live) return undefined;
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, [live]);
  const time = worked(rec, now, isToday);

  return (
    <Screen
      header={<>
        <Header
          title="Attendance details"
          right={(
            <Pressable onPress={() => setSheet(true)} accessibilityRole="button" accessibilityLabel="Attendance request" style={styles.addBtn}>
              <Icon name="add-outline" size={18} color={colors.onPrimary} />
              <AppText variant="smallStrong" color={colors.onPrimary}>Request</AppText>
            </Pressable>
          )}
        />
        <TopToast toast={toast} onDone={() => setToast(null)} />
      </>}
    >
      <Pressable onPress={() => setPicker(true)} accessibilityRole="button" accessibilityLabel={`Date ${shortDate(date)}. Change date`} style={styles.datePill}>
        <Icon name="calendar-outline" size={20} color={colors.primary} />
        <AppText variant="bodyStrong">{shortDate(date)}</AppText>
        <Icon name="chevron-down-outline" size={16} color={colors.textMuted} />
      </Pressable>

      {/* Working hours */}
      <View style={styles.hours} accessibilityLabel={`Working hours ${time.hm}`}>
        <View style={styles.hoursHead}>
          <Icon name="timer-outline" size={16} color={colors.textMuted} />
          <AppText variant="overline">Working hours</AppText>
        </View>
        <View style={styles.bigRow}>
          <AppText style={styles.big}>{time.hm}</AppText>
          <AppText style={styles.bigSec}>{`:${time.sec}`}</AppText>
        </View>
        <View style={styles.rule} />
        {/* The HRMS does not record breaks, so there is no figure to show. */}
        <DetailRow label="Total Break Time" value="—" />
        <DetailRow label="Shift Timing" value={user.shift ? user.shift.label : '—'} last />
      </View>

      {/* Your activity */}
      <View style={styles.actHead}>
        <View style={styles.actHeadTile}><Icon name="pulse-outline" size={15} color={colors.primary} /></View>
        <AppText variant="bodyStrong" numberOfLines={1} style={{ flex: 1, fontSize: 13, lineHeight: 18, fontWeight: '500' }}>Your activity</AppText>
      </View>
      <View style={styles.actCard}>
        {loading ? (
          <LoadingState label="Loading punches…" />
        ) : failed ? (
          <ErrorState title="Couldn't load punches" message={failed} actionLabel="Try again" onAction={() => { setLoadErr(null); setRetry((r) => r + 1); }} />
        ) : !rec.checkIn ? (
          <AppText variant="small" style={styles.empty}>{rec.status === 'upcoming' ? 'This date is in the future' : 'No activity on this day'}</AppText>
        ) : (
          <>
            <ActivityRow icon="log-in-outline" label="Punch In" value={formatTime(rec.checkIn)} badge={rec.isLate ? { label: 'Late', tone: 'warning' } : null} last={!rec.checkOut} />
            {rec.checkOut ? <ActivityRow icon="log-out-outline" tone="error" label="Punch Out" value={formatTime(rec.checkOut)} last /> : null}
          </>
        )}
      </View>

      <PunchRequestSheet visible={sheet} onClose={() => setSheet(false)} dateLabel={shortDate(date)} dateText={shortDate(date).replace(/^(\w+),\s*(\d+)\s+(\w{3})\w*\s+\d{4}$/, '$1 $3 $2')} isToday={isToday} defaultType={rec.checkIn && !rec.checkOut ? 'out' : 'in'} onSubmit={sendRequest} />

      <DatePickerModal
        visible={picker}
        title="Select date"
        value={date}
        maxDate={startOfDay(new Date())}
        onClose={() => setPicker(false)}
        onSelect={(d) => { setDate(d); setPicker(false); }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, backgroundColor: colors.primary, borderRadius: 999, paddingVertical: spacing.sm, paddingLeft: spacing.sm, paddingRight: spacing.md + 2 },
  datePill: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, alignSelf: 'flex-start', backgroundColor: colors.card, borderRadius: 999, paddingVertical: spacing.sm + 2, paddingHorizontal: spacing.lg, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  hours: { marginTop: spacing.lg, backgroundColor: colors.card, borderRadius: 24, borderWidth: 1, borderColor: colors.border, padding: spacing.xl },
  hoursHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  bigRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: spacing.sm },
  big: { fontSize: 46, lineHeight: 54, fontWeight: '600', color: colors.primary, fontVariant: ['tabular-nums'] },
  bigSec: { fontSize: 18, lineHeight: 26, fontWeight: '500', color: colors.primary, marginLeft: 2, fontVariant: ['tabular-nums'] },
  rule: { height: 1, backgroundColor: colors.border, marginVertical: spacing.lg },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  detailValue: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  actHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg, marginBottom: spacing.sm },
  actHeadTile: { width: 28, height: 28, borderRadius: 8, backgroundColor: colors.secondarySoft ?? '#EFE6DF', alignItems: 'center', justifyContent: 'center' },
  actCard: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md },
  actRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm + 2 },
  actDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  actTile: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  actText: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  empty: { paddingVertical: spacing.xl, textAlign: 'center' },
});
