import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Button, Card, Chip, EmptyState, ErrorState, Header, Icon, IconCircle, LoadingState, Screen, SectionHeader, StatusBadge } from '../../components';
import { colors, spacing } from '../../theme';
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

  return (
    <Screen edges={['top']} header={<Header title="Leave" large />}>
      {leaveSummary.length ? <AppText variant="overline">Leave taken · {new Date().getFullYear()}</AppText> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.balances} style={styles.balanceScroll}>
        {leaveSummary.map((b) => (
          <Card key={b.id} style={styles.balance}>
            <IconCircle name={b.icon} size={36} />
            <AppText variant="caption" style={{ marginTop: spacing.sm }}>{b.label}</AppText>
            <View style={styles.balRow}>
              <AppText variant="h1">{formatDays(b.approved)}</AppText>
              <AppText variant="small"> day{b.approved === 1 ? '' : 's'} approved</AppText>
            </View>
            <AppText variant="caption" color={b.pending ? colors.warning : colors.textMuted}>{b.pending ? `${formatDays(b.pending)} day(s) pending` : 'None pending'}</AppText>
          </Card>
        ))}
      </ScrollView>

      <Button title="Apply for leave" icon="add-outline" onPress={() => router.push('/apply-leave')} style={{ marginTop: spacing.lg }} />

      <SectionHeader title="My requests" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipScroll}>
        {FILTERS.map((f) => <Chip key={f} label={f === 'all' ? 'All' : leaveStatusMeta[f].label} selected={filter === f} onPress={() => setFilter(f)} />)}
      </ScrollView>

      {loading ? <LoadingState label="Loading requests…" /> : leaveStatus.error && !leaveStatus.loaded ? (
        <ErrorState title="Couldn't load your leave" message={leaveStatus.error} actionLabel="Try again" onAction={loadLeave} />
      ) : list.length === 0 ? (
        <EmptyState icon="document-text-outline" title="No requests found" message={filter === 'all' ? "You haven't applied for any leave yet." : `You have no ${leaveStatusMeta[filter].label.toLowerCase()} requests.`} actionLabel={filter === 'all' ? 'Apply for leave' : 'Show all requests'} onAction={() => (filter === 'all' ? router.push('/apply-leave') : setFilter('all'))} />
      ) : (
        <View style={{ gap: spacing.md }}>
          {list.map((l) => {
            const m = leaveStatusMeta[l.status];
            return (
              <Card key={l.id} onPress={() => router.push(`/leave/${l.id}`)} accessibilityLabel={`${l.typeName}, ${rangeLabel(l)}, ${m.label}`}>
                <View style={styles.reqTop}>
                  <IconCircle name={l.icon} size={40} />
                  <View style={{ flex: 1 }}>
                    <AppText variant="bodyStrong">{l.typeName}</AppText>
                    <AppText variant="small">{rangeLabel(l)} · {formatDays(l.days)} day{l.days === 1 ? '' : 's'}</AppText>
                  </View>
                  <Icon name="chevron-forward-outline" size={20} color={colors.placeholder} />
                </View>
                <View style={styles.reqBottom}>
                  <AppText variant="caption">{l.ref}</AppText>
                  <StatusBadge label={m.label} tone={m.tone} />
                </View>
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  balanceScroll: { marginHorizontal: -20, marginTop: spacing.sm },
  balances: { paddingHorizontal: 20, gap: spacing.md },
  balance: { width: 168 },
  balRow: { flexDirection: 'row', alignItems: 'baseline', marginVertical: spacing.sm },
  chipScroll: { marginHorizontal: -20, marginBottom: spacing.lg },
  chips: { paddingHorizontal: 20, gap: spacing.sm },
  reqTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  reqBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border },
});

