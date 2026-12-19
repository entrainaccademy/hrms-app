import { useEffect, useMemo, useState } from 'react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Card, CalendarGrid, EmptyState, ErrorState, Header, InfoRow, LoadingState, Screen, SectionHeader, StatusBadge, tones } from '../../components';
import { colors, radius, spacing } from '../../theme';
import { useApp } from '../../context/AppContext';
import { dayRecord, monthMap, statusMeta, weekStart, weeksOfMonth } from '../../utils/attendance';
import { addMonths, formatDuration, formatLongDate, formatMonthYear, formatTime, formatDayMonth, startOfDay, startOfMonth, toISODate, weekdayName } from '../../utils/date';

const MAX_BACK = 6;

// 10. Attendance history with calendar (GET /api/attendance/me for the visible month)
export default function Attendance() {
  const { attMap, loadedWeeks, weekError, setWeekError, loadWeek, loadMonthWeeks } = useApp();
  const now = new Date();
  const [month, setMonth] = useState(startOfMonth(now));
  const [selected, setSelected] = useState(now);
  const [selError, setSelError] = useState(null); // error loading the selected day's week
  const [retry, setRetry] = useState(0);

  // 1) The week containing the selected day loads first (one request) ...
  const selWeekKey = toISODate(weekStart(selected));
  const selLoaded = !!loadedWeeks[selWeekKey];
  useEffect(() => {
    let alive = true;
    setSelError(null);
    if (startOfDay(weekStart(selected)) > startOfDay(now)) return undefined; // future week: nothing to fetch
    loadWeek(weekStart(selected)).catch((e) => { if (alive) setSelError(e.message); });
    return () => { alive = false; };
  }, [selWeekKey, retry]); // eslint-disable-line react-hooks/exhaustive-deps

  // 2) ... then the rest of the visible month, one week per request (cached, cancelled when leaving the month).
  const monthKey = toISODate(month);
  useEffect(() => {
    setWeekError(null);
    const token = { cancelled: false };
    loadMonthWeeks(month, token);
    return () => { token.cancelled = true; };
  }, [monthKey, retry]); // eslint-disable-line react-hooks/exhaustive-deps
  const weeks = weeksOfMonth(month, now);
  const monthLoaded = weeks.every((w) => loadedWeeks[toISODate(w)]);
  const map = useMemo(() => monthMap(attMap, month), [attMap, month]);
  const loading = !selLoaded && !selError && startOfDay(weekStart(selected)) <= startOfDay(now);
  const error = selError;

  // const summary = useMemo(() => summarise(map), [map]); // used by the hidden summary cards
  const sel = dayRecord(selected, attMap, now);
  const meta = statusMeta[sel.status];
  const recent = useMemo(
    () => Object.values(map).filter((r) => r.checkIn).sort((a, b) => b.key.localeCompare(a.key)).slice(0, 7),
    [map],
  );

  const changeMonth = (delta) => {
    const m = addMonths(month, delta);
    setMonth(m);
    setSelected(m.getMonth() === now.getMonth() && m.getFullYear() === now.getFullYear() ? now : m);
  };

  const canNext = month < startOfMonth(now);
  const canPrev = month > addMonths(startOfMonth(now), -MAX_BACK);

  return (
    <Screen edges={['top']} header={<Header title="Attendance" large />}>
      <Card>
        <CalendarGrid
          month={month}
          onMonthChange={changeMonth}
          selected={selected}
          onSelect={(d) => { setSelected(d); if (startOfDay(d) <= startOfDay(now)) router.push(`/attendance-day?date=${toISODate(d)}`); }}
          today={now}
          canGoPrev={canPrev}
          canGoNext={canNext}
          getMeta={(d) => {
            const r = dayRecord(d, attMap, now);
            const showDot = r.status === 'present' || r.status === 'late';
            return { tone: showDot ? statusMeta[r.status].tone : null, label: statusMeta[r.status].label };
          }}
        />
        <View style={styles.legend}>
          {[['Present', 'success'], ['Late', 'warning']].map(([l, t]) => (
            <View key={l} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: tones[t].fg }]} />
              <AppText variant="caption">{l}</AppText>
            </View>
          ))}
        </View>
      </Card>

      {loading ? <LoadingState label="Loading attendance…" /> : error ? (
        <ErrorState title="Couldn't load attendance" message={error} onAction={() => setRetry((r) => r + 1)} />
      ) : (
        <>
          <SectionHeader title={formatMonthYear(month)} />
          {!monthLoaded ? (
            <View style={styles.progress} accessibilityLiveRegion="polite">
              <AppText variant="caption">{weekError ? 'Some weeks could not be loaded.' : 'Loading earlier weeks…'}</AppText>
              {weekError ? (
                <Pressable onPress={() => setRetry((r) => r + 1)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Retry loading weeks"><AppText variant="smallStrong" color={colors.secondary}>Retry</AppText></Pressable>
              ) : null}
            </View>
          ) : null}
          {/* Present / Late / Absent / Leave summary cards hidden for now
          <View style={styles.summary}>
            // Absent and Leave need weekly-off, holiday and leave data the attendance API does not provide yet.
            {[['Present', summary.present, colors.success], ['Late', summary.late, colors.warning], ['Absent', '—', colors.error], ['Leave', '—', colors.secondary]].map(([l, v, c]) => (
              <Card key={l} style={styles.sumCard}>
                <AppText variant="h1" color={c}>{v}</AppText>
                <AppText variant="caption">{l}</AppText>
              </Card>
            ))}
          </View>
          */}

          <SectionHeader title={formatLongDate(selected)} />
          <Card padded={false}>
            <View style={styles.selHead}><StatusBadge label={meta.label} tone={meta.tone} /></View>
            {sel.checkIn ? (
              <>
                <InfoRow label="Check-in" value={formatTime(sel.checkIn)} />
                <InfoRow label="Check-out" value={sel.checkOut ? formatTime(sel.checkOut) : 'Not yet'} />
                <InfoRow label="Working hours" value={sel.minutes != null ? formatDuration(sel.minutes) : 'In progress'} last />
              </>
            ) : (
              <View style={{ padding: spacing.lg, paddingTop: spacing.sm }}>
                <AppText variant="small">
                  {sel.status === 'upcoming' ? 'This date is in the future.' : 'No attendance record for this day.'}
                </AppText>
              </View>
            )}
          </Card>

          <SectionHeader title="Recent records" />
          {recent.length === 0 ? (
            <EmptyState icon="calendar-outline" title="No records yet" message="Attendance for this month will appear here once you check in." />
          ) : (
            <Card padded={false}>
              {recent.map((r, i) => {
                const m = statusMeta[r.status];
                return (
                  <View key={r.key} style={[styles.rec, i < recent.length - 1 && styles.recDivider]}>
                    <View style={styles.recDate}>
                      <AppText variant="h3">{r.date.getDate()}</AppText>
                      <AppText variant="caption">{weekdayName(r.date).slice(0, 3)}</AppText>
                    </View>
                    <View style={{ flex: 1 }}>
                      <AppText variant="smallStrong">{`${formatTime(r.checkIn)} – ${r.checkOut ? formatTime(r.checkOut) : '…'}`}</AppText>
                      <AppText variant="caption">{r.minutes != null ? formatDuration(r.minutes) : formatDayMonth(r.date)}</AppText>
                    </View>
                    <StatusBadge label={m.label} tone={m.tone} />
                  </View>
                );
              })}
            </Card>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: -spacing.xs, marginBottom: spacing.md },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg, marginTop: spacing.lg, justifyContent: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  summary: { flexDirection: 'row', gap: spacing.sm },
  sumCard: { flex: 1, alignItems: 'center', paddingHorizontal: spacing.xs },
  selHead: { padding: spacing.lg, paddingBottom: spacing.xs },
  rec: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  recDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  recDate: { width: 40, alignItems: 'center', backgroundColor: colors.background, borderRadius: radius.sm, paddingVertical: spacing.xs },
});
