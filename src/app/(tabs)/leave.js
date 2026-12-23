import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Chip, EmptyState, ErrorState, Header, Icon, LoadingState, Screen, StatusBadge } from '../../components';
import { colors, radius, spacing } from '../../theme';
import { useApp } from '../../context/AppContext';
import { formatDays, leaveStatusMeta, rangeLabel } from '../../utils/leave';

const FILTERS = ['all', 'pending', 'approved', 'rejected', 'cancelled'];

// 11. Leave management
export default function Leave() {
  const { leaves, leaveSummary, leaveStatus, loadLeave } = useApp();
  const [filter, setFilter] = useState('all');
  const loading = leaveStatus.loading && !leaveStatus.loaded;
  useEffect(() => { loadLeave(); }, [loadLeave]); // refresh whenever the tab is opened (HR may have decided)
  const list = leaves.filter((l) => filter === 'all' || l.status === filter);
  const taken = leaveSummary.reduce((a, b) => a + b.approved, 0);
  const waiting = leaveSummary.reduce((a, b) => a + b.pending, 0);

  const apply = (
    <Pressable onPress={() => router.push('/apply-leave')} accessibilityRole="button" accessibilityLabel="Apply for leave" style={styles.addBtn}>
      <Icon name="add-outline" size={18} color={colors.onPrimary} />
      <AppText variant="smallStrong" color={colors.onPrimary}>Apply</AppText>
    </Pressable>
  );

  return (
    <Screen edges={['top']} header={<Header title="Leave" large right={apply} />}>
      {/* Summary */}
      <View style={styles.summary} accessibilityLabel={`${formatDays(taken)} days of leave approved this year`}>
        <View style={styles.sumHead}>
          <Icon name="calendar-outline" size={16} color={colors.textMuted} />
          <AppText variant="overline">Leave taken · {new Date().getFullYear()}</AppText>
        </View>
        <View style={styles.bigRow}>
          <AppText style={styles.big}>{formatDays(taken)}</AppText>
          <AppText style={styles.bigUnit}>{taken === 1 ? 'day approved' : 'days approved'}</AppText>
          {waiting ? <AppText variant="small" color={colors.warning} style={styles.pend}>{formatDays(waiting)} pending</AppText> : null}
        </View>
        {leaveSummary.length ? <View style={styles.rule} /> : null}
        {leaveSummary.map((b, i) => (
          <View key={b.id} style={[styles.typeRow, i < leaveSummary.length - 1 && { marginBottom: spacing.md }]}>
            <View style={styles.tile}><Icon name={b.icon} size={18} color={colors.primary} /></View>
            <AppText variant="bodyStrong" style={[styles.rowText, { flex: 1 }]}>{b.label}</AppText>
            <AppText variant="bodyStrong" style={styles.rowText}>{formatDays(b.approved)} approved{b.pending ? ` · ${formatDays(b.pending)} pending` : ''}</AppText>
          </View>
        ))}
      </View>

      {/* My requests */}
      <View style={styles.head}>
        <View style={styles.headTile}><Icon name="document-text-outline" size={15} color={colors.primary} /></View>
        <AppText variant="bodyStrong" numberOfLines={1} style={{ flex: 1, fontSize: 13, lineHeight: 18, fontWeight: '500' }}>My requests</AppText>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipScroll}>
        {FILTERS.map((f) => <Chip compact key={f} label={f === 'all' ? 'All' : leaveStatusMeta[f].label} selected={filter === f} onPress={() => setFilter(f)} />)}
      </ScrollView>

      {loading ? <LoadingState label="Loading requests…" /> : leaveStatus.error && !leaveStatus.loaded ? (
        <ErrorState title="Couldn't load your leave" message={leaveStatus.error} actionLabel="Try again" onAction={loadLeave} />
      ) : list.length === 0 ? (
        <EmptyState icon="document-text-outline" title="No requests found" message={filter === 'all' ? "You haven't applied for any leave yet." : `You have no ${leaveStatusMeta[filter].label.toLowerCase()} requests.`} actionLabel={filter === 'all' ? 'Apply for leave' : 'Show all requests'} onAction={() => (filter === 'all' ? router.push('/apply-leave') : setFilter('all'))} />
      ) : (
        <View style={styles.card}>
          {list.map((l, i) => {
            const m = leaveStatusMeta[l.status];
            return (
              <Pressable key={l.id} onPress={() => router.push(`/leave/${l.id}`)} accessibilityRole="button" accessibilityLabel={`${l.typeName}, ${rangeLabel(l)}, ${m.label}`} style={({ pressed }) => [styles.row, i < list.length - 1 && styles.divider, pressed && { opacity: 0.7 }]}>
                <View style={styles.reqTile}><Icon name={l.icon} size={16} color={colors.primary} /></View>
                <View style={{ flex: 1 }}>
                  <AppText variant="bodyStrong" style={styles.rowText}>{l.typeName}</AppText>
                  <AppText variant="caption">{rangeLabel(l)} · {formatDays(l.days)} day{l.days === 1 ? '' : 's'} · {l.ref}</AppText>
                </View>
                <StatusBadge plain label={m.label} tone={m.tone} />
              </Pressable>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, backgroundColor: colors.primary, borderRadius: 999, paddingVertical: spacing.sm, paddingLeft: spacing.sm, paddingRight: spacing.md + 2 },
  summary: { backgroundColor: colors.card, borderRadius: 24, borderWidth: 1, borderColor: colors.border, padding: spacing.xl },
  sumHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  bigRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', marginTop: spacing.sm },
  big: { fontSize: 46, lineHeight: 54, fontWeight: '600', color: colors.primary, fontVariant: ['tabular-nums'] },
  bigUnit: { fontSize: 14, lineHeight: 20, fontWeight: '500', color: colors.textMuted, marginLeft: spacing.sm },
  pend: { marginLeft: spacing.md },
  rule: { height: 1, backgroundColor: colors.border, marginVertical: spacing.lg },
  typeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  tile: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.infoSoft, alignItems: 'center', justifyContent: 'center' },
  rowText: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg, marginBottom: spacing.sm },
  headTile: { width: 28, height: 28, borderRadius: 8, backgroundColor: colors.secondarySoft ?? '#EFE6DF', alignItems: 'center', justifyContent: 'center' },
  chipScroll: { marginHorizontal: -20, marginBottom: spacing.md },
  chips: { paddingHorizontal: 20, gap: spacing.xs + 2 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  reqTile: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.infoSoft, alignItems: 'center', justifyContent: 'center' },
});
