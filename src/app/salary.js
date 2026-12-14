import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Card, Chip, EmptyState, ErrorState, Header, Icon, InfoRow, LoadingState, Screen, SectionHeader, Button, useSnackbar } from '../components';
import { colors, radius, spacing } from '../theme';
import { CURRENCY, buildSalarySlips } from '../data/mock';
import { formatShortDate } from '../utils/date';
import useSimulatedLoad from '../utils/useSimulatedLoad';

const money = (n, hidden) => (hidden ? `${CURRENCY} ••••••` : `${CURRENCY} ${n.toLocaleString('en-IN')}`);

// 14. Salary slips
export default function Salary() {
  const slips = useMemo(() => buildSalarySlips(), []);
  const [selected, setSelected] = useState(slips[0].id);
  const [hidden, setHidden] = useState(false);
  const [loading, reload] = useSimulatedLoad(800);
  const [snack, show] = useSnackbar();
  const slip = slips.find((s) => s.id === selected);

  return (
    <>
      <Screen header={<Header title="Salary slips" />}>
        {loading ? <LoadingState label="Loading salary slips…" /> : !slip ? (
          <ErrorState title="Couldn't load salary slips" message="Check your connection and try again." onAction={reload} />
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: 20 }} style={{ marginHorizontal: -20, marginBottom: spacing.lg }}>
              {slips.map((s) => <Chip key={s.id} label={s.short} selected={s.id === selected} onPress={() => setSelected(s.id)} />)}
            </ScrollView>

            <View style={styles.hero}>
              <View style={styles.heroRow}>
                <AppText variant="small" color={colors.onPrimaryMuted}>Net pay · {slip.label}</AppText>
                <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10} accessibilityRole="button" accessibilityLabel={hidden ? 'Show amounts' : 'Hide amounts'}>
                  <Icon name={hidden ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.onPrimary} />
                </Pressable>
              </View>
              <AppText variant="display" color={colors.onPrimary} style={{ marginTop: spacing.xs }}>{money(slip.net, hidden)}</AppText>
              <AppText variant="caption" color={colors.onPrimaryMuted} style={{ marginTop: spacing.xs }}>Paid on {formatShortDate(slip.paidOn)} · {slip.daysPaid} days paid</AppText>
            </View>

            <SectionHeader title="Earnings" />
            <Card padded={false}>
              {slip.earnings.map(([l, v]) => <InfoRow key={l} label={l} value={money(v, hidden)} />)}
              <InfoRow label="Gross earnings" value={money(slip.gross, hidden)} last valueColor={colors.success} />
            </Card>

            <SectionHeader title="Deductions" />
            <Card padded={false}>
              {slip.deductionItems.map(([l, v]) => <InfoRow key={l} label={l} value={money(v, hidden)} />)}
              <InfoRow label="Total deductions" value={money(slip.deductions, hidden)} last valueColor={colors.error} />
            </Card>

            <Button title="Download PDF" icon="download-outline" variant="secondary" onPress={() => show(`${slip.label} slip download simulated`)} style={{ marginTop: spacing.xl }} />
          </>
        )}
      </Screen>
      {snack}
    </>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.primary, borderRadius: radius.xl, padding: spacing.xl },
  heroRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
