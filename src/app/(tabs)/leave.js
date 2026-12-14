import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Button, Card, Chip, EmptyState, Header, Icon, IconCircle, LoadingState, ProgressBar, Screen, SectionHeader, StatusBadge } from '../../components';
import { colors, spacing } from '../../theme';
import { useApp } from '../../context/AppContext';
import { leaveTypes } from '../../data/mock';
import { leaveStatusMeta, rangeLabel } from '../../utils/leave';
import useSimulatedLoad from '../../utils/useSimulatedLoad';

const FILTERS = ['all', 'pending', 'approved', 'rejected', 'cancelled'];

// 11. Leave management
export default function Leave() {
  const { leaves, balances } = useApp();
  const [filter, setFilter] = useState('all');
  const [loading] = useSimulatedLoad(450);
  const list = leaves.filter((l) => filter === 'all' || l.status === filter);

  return (
    <Screen edges={['top']} header={<Header title="Leave" large />}>
      <AppText variant="overline">Leave balance</AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.balances} style={styles.balanceScroll}>
        {balances.map((b) => (
          <Card key={b.id} style={styles.balance}>
            <IconCircle name={b.icon} size={36} />
            <AppText variant="caption" style={{ marginTop: spacing.sm }}>{b.label}</AppText>
            <View style={styles.balRow}>
              <AppText variant="h1">{b.remaining}</AppText>
              <AppText variant="small"> / {b.total} days</AppText>
            </View>
            <ProgressBar value={((b.total - b.remaining) / b.total) * 100} color={colors.secondary} />
            {b.pending ? <AppText variant="caption" color={colors.warning} style={{ marginTop: spacing.xs }}>{b.pending} day(s) pending</AppText> : null}
          </Card>
        ))}
      </ScrollView>

      <Button title="Apply for leave" icon="add-outline" onPress={() => router.push('/apply-leave')} style={{ marginTop: spacing.lg }} />

      <SectionHeader title="My requests" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipScroll}>
        {FILTERS.map((f) => <Chip key={f} label={f === 'all' ? 'All' : leaveStatusMeta[f].label} selected={filter === f} onPress={() => setFilter(f)} />)}
      </ScrollView>

      {loading ? <LoadingState label="Loading requests…" /> : list.length === 0 ? (
        <EmptyState icon="document-text-outline" title="No requests found" message={filter === 'all' ? "You haven't applied for any leave yet." : `You have no ${leaveStatusMeta[filter].label.toLowerCase()} requests.`} actionLabel={filter === 'all' ? 'Apply for leave' : 'Show all requests'} onAction={() => (filter === 'all' ? router.push('/apply-leave') : setFilter('all'))} />
      ) : (
        <View style={{ gap: spacing.md }}>
          {list.map((l) => {
            const t = leaveTypes.find((x) => x.id === l.type);
            const m = leaveStatusMeta[l.status];
            return (
              <Card key={l.id} onPress={() => router.push(`/leave/${l.id}`)} accessibilityLabel={`${t.label}, ${rangeLabel(l)}, ${m.label}`}>
                <View style={styles.reqTop}>
                  <IconCircle name={t.icon} size={40} />
                  <View style={{ flex: 1 }}>
                    <AppText variant="bodyStrong">{t.label}</AppText>
                    <AppText variant="small">{rangeLabel(l)} · {l.days} day{l.days === 1 ? '' : 's'}</AppText>
                  </View>
                  <Icon name="chevron-forward-outline" size={20} color={colors.placeholder} />
                </View>
                <View style={styles.reqBottom}>
                  <AppText variant="caption">{l.id}</AppText>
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

