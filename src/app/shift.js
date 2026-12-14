import { StyleSheet, View } from 'react-native';
import { AppText, Card, Header, Icon, IconCircle, InfoRow, Screen, SectionHeader, StatusBadge } from '../components';
import { colors, spacing } from '../theme';
import { shift, upcomingShiftChanges, weeklySchedule, workLocation } from '../data/mock';
import { formatLongDate } from '../utils/date';

// 15. Shift details
export default function Shift() {
  const todayIdx = (new Date().getDay() + 6) % 7; // Mon = 0
  return (
    <Screen header={<Header title="Shift details" />}>
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <AppText variant="overline" color={colors.onPrimaryMuted}>Today's shift</AppText>
          <StatusBadge label="Assigned" tone="success" />
        </View>
        <AppText variant="h1" color={colors.onPrimary} style={{ marginTop: spacing.sm }}>{shift.name}</AppText>
        <AppText variant="display" color={colors.onPrimary} style={styles.time}>{shift.startLabel} – {shift.endLabel}</AppText>
      </View>

      <SectionHeader title="Timing" />
      <Card padded={false}>
        <InfoRow label="Shift duration" value={`${shift.hours} hours`} />
        <InfoRow label="Break" value={shift.breakLabel} />
        <InfoRow label="Grace period" value={`${shift.graceMinutes} minutes`} />
        <InfoRow label="Late after" value="09:40 AM" last />
      </Card>

      <SectionHeader title="Work location" />
      <Card>
        <View style={styles.loc}>
          <IconCircle name="location-outline" size={44} />
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong">{workLocation.name}</AppText>
            <AppText variant="small">{workLocation.address}</AppText>
            <AppText variant="caption" style={{ marginTop: spacing.xs }}>Attendance allowed within {workLocation.radiusMeters} m</AppText>
          </View>
        </View>
      </Card>

      <SectionHeader title="This week" />
      <Card padded={false}>
        {weeklySchedule.map((d, i) => {
          const isToday = i === todayIdx;
          return (
            <View key={d.day} style={[styles.week, i < weeklySchedule.length - 1 && styles.weekDivider, isToday && { backgroundColor: colors.infoSoft }]}>
              <AppText variant="smallStrong" style={{ width: 44 }}>{d.day}</AppText>
              <View style={{ flex: 1 }}>
                <AppText variant="small" color={d.time ? colors.text : colors.textMuted}>{d.label}</AppText>
                {d.time ? <AppText variant="caption">{d.time}</AppText> : null}
              </View>
              {isToday ? <StatusBadge label="Today" tone="info" /> : null}
            </View>
          );
        })}
      </Card>

      <SectionHeader title="Upcoming changes" />
      {upcomingShiftChanges.map((c) => (
        <Card key={c.id}>
          <View style={styles.loc}>
            <IconCircle name="swap-horizontal-outline" tone="warning" size={44} />
            <View style={{ flex: 1 }}>
              <AppText variant="bodyStrong">{c.title}</AppText>
              <AppText variant="small">{formatLongDate(c.date)}</AppText>
              <AppText variant="small">{c.time}</AppText>
              <AppText variant="caption" style={{ marginTop: spacing.xs }}>{c.note}</AppText>
            </View>
          </View>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.primary, borderRadius: 24, padding: spacing.xl },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  time: { fontSize: 26, lineHeight: 34, marginTop: spacing.xs },
  loc: { flexDirection: 'row', gap: spacing.md },
  week: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  weekDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
});
