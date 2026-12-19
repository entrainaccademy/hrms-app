import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { AppText, Card, Chip, EmptyState, ErrorState, Header, Icon, InfoRow, LoadingState, Screen, SectionHeader, Button, useSnackbar } from '../components';
import { colors, radius, spacing } from '../theme';
import { CURRENCY } from '../data/mock';
import { formatShortDate } from '../utils/date';
import { fetchPayslipPdf, fetchPayslips } from '../api/payslips';
import { parsePayslip, sortPayslips } from '../utils/payslip';

const money = (n, hidden) => (hidden ? `${CURRENCY} ••••••` : `${CURRENCY} ${n.toLocaleString('en-IN')}`);

// 14. Salary slips (GET /payslips, PDF from GET /payslips/{id}/pdf)
export default function Salary() {
  const [slips, setSlips] = useState([]);
  const [selected, setSelected] = useState(null);
  const [hidden, setHidden] = useState(false);
  const [state, setState] = useState({ loading: true, error: null });
  const [downloading, setDownloading] = useState(false);
  const [snack, show] = useSnackbar();

  const load = useCallback(async () => {
    setState({ loading: true, error: null });
    try {
      const list = sortPayslips((await fetchPayslips()).filter((p) => p.status !== 'draft').map(parsePayslip));
      setSlips(list);
      setSelected((cur) => (list.some((s) => s.id === cur) ? cur : list[0]?.id ?? null));
      setState({ loading: false, error: null });
    } catch (e) {
      setState({ loading: false, error: e.message });
    }
  }, []);
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);

  const slip = slips.find((s) => s.id === selected);

  const download = async () => {
    if (!slip || downloading) return;
    setDownloading(true);
    let step = 'downloading';
    try {
      const bytes = await fetchPayslipPdf(slip.id);
      step = 'saving';
      const file = new File(Paths.cache, `payslip-${slip.year}-${String(slip.month).padStart(2, '0')}.pdf`);
      if (file.exists) file.delete();
      file.create();
      await file.write(bytes);
      step = 'opening';
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', dialogTitle: `Payslip ${slip.label}` });
      else show('Sharing is not available on this device');
    } catch (e) {
      console.warn('Payslip PDF failed while', step, e);
      show(step === 'downloading' ? (e.message || 'Could not download the payslip') : `Could not ${step === 'saving' ? 'save' : 'open'} the PDF: ${e.message || 'unknown error'}`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <Screen header={<Header title="Salary slips" />}>
        {state.loading ? <LoadingState label="Loading salary slips…" /> : state.error ? (
          <ErrorState title="Couldn't load salary slips" message={state.error} onAction={load} />
        ) : !slip ? (
          <EmptyState icon="wallet-outline" title="No salary slips yet" message="Your salary slips will appear here once HR publishes them." />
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
              <AppText variant="caption" color={colors.onPrimaryMuted} style={{ marginTop: spacing.xs }}>
                {slip.publishedAt ? `Published ${formatShortDate(slip.publishedAt)}` : 'Published'}{slip.lopDays > 0 ? ` · ${slip.lopDays} loss of pay ${slip.lopDays === 1 ? 'day' : 'days'}` : ''}
              </AppText>
            </View>

            <SectionHeader title="Earnings" />
            <Card padded={false}>
              {slip.earnings.map(([l, v], i) => <InfoRow key={`${l}-${i}`} label={l} value={money(v, hidden)} />)}
              <InfoRow label="Gross earnings" value={money(slip.gross, hidden)} last valueColor={colors.success} />
            </Card>

            <SectionHeader title="Deductions" />
            <Card padded={false}>
              {slip.deductionItems.map(([l, v], i) => <InfoRow key={`${l}-${i}`} label={l} value={money(v, hidden)} />)}
              <InfoRow label="Total deductions" value={money(slip.deductions, hidden)} last valueColor={colors.error} />
            </Card>

            <Button title="Download PDF" icon="download-outline" variant="secondary" loading={downloading} onPress={download} style={{ marginTop: spacing.xl }} />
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
