import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Avatar, Button, Card, HeaderIconButton, Icon, IconCircle, ProgressBar, Screen, SectionHeader, StatusBadge } from '../../components';
import { colors, radius, spacing } from '../../theme';
import { useApp } from '../../context/AppContext';
import { getMonthRecords, shift, summarise } from '../../data/mock';
import { formatClock, formatDuration, formatLongDate, formatMonthYear, formatTime, greeting, minutesBetween } from '../../utils/date';

// 3. Home dashboard
export default function Home() {
  const { user, today, attendanceStatus, leaves, unreadCount } = useApp();
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const clock = formatClock(now);
  const summary = useMemo(() => summarise(getMonthRecords(now, leaves, today, now)), [now.getDate(), leaves, today]); // eslint-disable-line react-hooks/exhaustive-deps

  const status = {
    not_checked_in: { label: 'Not checked in', tone: 'neutral' },
    checked_in: { label: 'Checked in', tone: 'success' },
    checked_out: { label: 'Day completed', tone: 'info' },
  }[attendanceStatus];

  const workedMinutes = today.checkIn ? minutesBetween(today.checkIn, today.checkOut || now) : null;
  const action = attendanceStatus === 'not_checked_in'
    ? { title: 'Check In', icon: 'log-in-outline', onPress: () => router.push('/location-check?mode=in') }
    : attendanceStatus === 'checked_in'
      ? { title: 'Check Out', icon: 'log-out-outline', onPress: () => router.push('/location-check?mode=out') }
      : { title: 'Attendance completed for today', icon: 'checkmark-circle-outline', disabled: true };

  const shortcuts = [
    { label: 'Attendance', icon: 'calendar-outline', to: '/(tabs)/attendance' },
    { label: 'Leave', icon: 'document-text-outline', to: '/(tabs)/leave' },
    { label: 'Salary', icon: 'wallet-outline', to: '/salary' },
    { label: 'Shift', icon: 'time-outline', to: '/shift' },
  ];

  return (
    <Screen edges={['top']}>
      <View style={styles.top}>
        <View>
          <AppText style={styles.brand}>MIREVA</AppText>
          <AppText variant="overline" color={colors.secondary}>Staff</AppText>
        </View>
        <HeaderIconButton name="notifications-outline" label={`Notifications, ${unreadCount} unread`} badge={unreadCount} onPress={() => router.push('/notifications')} />
      </View>

      {/* Greeting + clock */}
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <Pressable onPress={() => router.push('/(tabs)/profile')} accessibilityRole="button" accessibilityLabel="Open profile">
            <Avatar name={user.name} size={52} inverse />
          </Pressable>
          <View style={{ flex: 1 }}>
            <AppText variant="small" color={colors.onPrimaryMuted}>{greeting(now)},</AppText>
            <AppText variant="h2" color={colors.onPrimary} numberOfLines={1}>{user.name}</AppText>
            <AppText variant="caption" color={colors.onPrimaryMuted} numberOfLines={1}>{user.role} · {user.id}</AppText>
          </View>
        </View>
        <View style={styles.heroDivider} />
        <AppText variant="small" color={colors.onPrimaryMuted}>{formatLongDate(now)}</AppText>
        <View style={styles.clockRow} accessibilityLabel={`Current time ${clock.time} ${clock.period}`}>
          <AppText variant="clock" color={colors.onPrimary}>{clock.time}</AppText>
          <AppText variant="h3" color={colors.onPrimaryMuted} style={styles.clockMeta}>{`:${clock.seconds} ${clock.period}`}</AppText>
        </View>
      </View>

      {/* Today's attendance */}
      <Card style={{ marginTop: spacing.lg }}>
        <View style={styles.rowBetween}>
          <AppText variant="h3">Today's attendance</AppText>
          <StatusBadge label={status.label} tone={status.tone} />
        </View>
        <View style={styles.times}>
          <View style={styles.timeBox}>
            <View style={styles.timeLabel}><Icon name="log-in-outline" size={18} color={colors.success} /><AppText variant="caption">Check-in</AppText></View>
            <AppText variant="h2">{formatTime(today.checkIn)}</AppText>
          </View>
          <View style={styles.vr} />
          <View style={styles.timeBox}>
            <View style={styles.timeLabel}><Icon name="log-out-outline" size={18} color={colors.error} /><AppText variant="caption">Check-out</AppText></View>
            <AppText variant="h2">{formatTime(today.checkOut)}</AppText>
          </View>
        </View>
        <View style={styles.metaRow}>
          <Icon name="time-outline" size={16} color={colors.textMuted} />
          <AppText variant="small" style={{ flex: 1 }}>{shift.name} · {shift.startLabel} – {shift.endLabel}</AppText>
          {workedMinutes != null ? <AppText variant="smallStrong">{formatDuration(workedMinutes)}</AppText> : null}
        </View>
        <Button title={action.title} icon={action.icon} disabled={action.disabled} onPress={action.onPress} variant={action.disabled ? 'secondary' : 'primary'} style={{ marginTop: spacing.lg }} />
      </Card>

      {/* Monthly summary */}
      <SectionHeader title="This month" actionLabel="View all" onAction={() => router.push('/(tabs)/attendance')} />
      <Card>
        <View style={styles.rowBetween}>
          <AppText variant="small">{formatMonthYear(now)}</AppText>
          <AppText variant="smallStrong">{summary.percentage}% attendance</AppText>
        </View>
        <View style={{ marginTop: spacing.sm }}><ProgressBar value={summary.percentage} /></View>
        <View style={styles.stats}>
          <Stat label="Present" value={summary.present} color={colors.success} />
          <Stat label="Late" value={summary.late} color={colors.warning} />
          <Stat label="Absent" value={summary.absent} color={colors.error} />
          <Stat label="Leave" value={summary.leave} color={colors.secondary} />
        </View>
      </Card>

      {/* Shortcuts */}
      <SectionHeader title="Quick access" />
      <View style={styles.shortcuts}>
        {shortcuts.map((s) => (
          <Pressable key={s.label} onPress={() => router.push(s.to)} accessibilityRole="button" accessibilityLabel={s.label} style={({ pressed }) => [styles.shortcut, pressed && { opacity: 0.8 }]}>
            <IconCircle name={s.icon} size={44} />
            <AppText variant="caption" color={colors.text} style={{ fontWeight: '600' }}>{s.label}</AppText>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

function Stat({ label, value, color }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
      <AppText variant="h1" color={color}>{value}</AppText>
      <AppText variant="caption">{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  brand: { fontSize: 18, lineHeight: 22, fontWeight: '700', letterSpacing: 4, color: colors.primary },
  hero: { backgroundColor: colors.primary, borderRadius: radius.xl, padding: spacing.xl },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  heroDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.16)', marginVertical: spacing.lg },
  clockRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  clockMeta: { fontVariant: ['tabular-nums'] },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  times: { flexDirection: 'row', marginTop: spacing.lg, backgroundColor: colors.background, borderRadius: radius.md, paddingVertical: spacing.md },
  timeBox: { flex: 1, alignItems: 'center', gap: 2 },
  timeLabel: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  vr: { width: 1, backgroundColor: colors.border },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  stats: { flexDirection: 'row', marginTop: spacing.lg },
  stat: { flex: 1, alignItems: 'center' },
  shortcuts: { flexDirection: 'row', gap: spacing.md },
  shortcut: { flex: 1, minHeight: 92, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, paddingVertical: spacing.md, paddingHorizontal: spacing.xs },
});
