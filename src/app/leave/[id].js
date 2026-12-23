import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, Button, Card, ConfirmDialog, ErrorState, Header, Icon, InfoRow, Screen, StatusBadge } from '../../components';
import { colors, spacing } from '../../theme';
import { useApp } from '../../context/AppContext';
import { formatShortDate, parseISODate } from '../../utils/date';
import { formatDays, leaveStatusMeta, rangeLabel } from '../../utils/leave';

// 13. Leave request details
export default function LeaveDetails() {
  const { id } = useLocalSearchParams();
  const { leaves, cancelLeave, loadLeave } = useApp();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cancelError, setCancelError] = useState(null);
  const leave = leaves.find((l) => l.id === id);

  if (!leave) {
    return (
      <Screen header={<Header title="Request details" />}>
        <ErrorState icon="document-text-outline" title="Request not found" message="This leave request doesn't exist or was removed." actionLabel="Back to leave" onAction={() => router.replace('/(tabs)/leave')} />
      </Screen>
    );
  }

  const meta = leaveStatusMeta[leave.status];
  const timeline = [
    { label: 'Request submitted', sub: leave.appliedOn ? formatShortDate(parseISODate(leave.appliedOn)) : '—', state: 'done' },
    { label: 'Sent for approval', sub: 'Awaiting review', state: leave.status === 'pending' ? 'active' : 'done' },
    leave.status === 'approved' && { label: 'Approved', sub: leave.approver || 'HR', state: 'done', tone: 'success' },
    leave.status === 'rejected' && { label: 'Rejected', sub: leave.approver || 'HR', state: 'done', tone: 'error' },
    leave.status === 'cancelled' && { label: 'Cancelled by you', sub: 'Request withdrawn', state: 'done', tone: 'neutral' },
  ].filter(Boolean);

  return (
    <Screen
      header={<Header title="Request details" subtitle={leave.ref} />}
      footer={leave.status === 'pending' ? <Button title="Cancel request" variant="danger" icon="close-outline" onPress={() => setConfirm(true)} /> : null}
    >
      <Card>
        <View style={styles.head}>
          <View style={{ flex: 1 }}>
            <AppText variant="h2">{leave.typeName}</AppText>
            <AppText variant="small">{rangeLabel(leave)}</AppText>
          </View>
          <StatusBadge plain label={meta.label} tone={meta.tone} />
        </View>
      </Card>

      <Card padded={false} style={{ marginTop: spacing.md }}>
        <InfoRow label="Duration" value={`${formatDays(leave.days)} day${leave.days === 1 ? '' : 's'}${leave.halfDay ? ' (half day)' : ''}`} />
        <InfoRow label="From" value={formatShortDate(parseISODate(leave.from))} />
        <InfoRow label="To" value={formatShortDate(parseISODate(leave.to))} />
        <InfoRow label="Applied on" value={leave.appliedOn ? formatShortDate(parseISODate(leave.appliedOn)) : '—'} />
        <InfoRow label="Reviewed by" value={leave.approver || 'Not reviewed yet'} last />
      </Card>

      <AppText variant="h3" style={styles.sec}>Reason</AppText>
      <Card><AppText variant="small" color={colors.text}>{leave.reason}</AppText></Card>

      {leave.remarks ? (
        <>
          <AppText variant="h3" style={styles.sec}>Reviewer remarks</AppText>
          <Card tone={leave.status === 'rejected' ? { bg: colors.errorSoft } : { bg: colors.successSoft }}>
            <AppText variant="small" color={colors.text}>{leave.remarks}</AppText>
          </Card>
        </>
      ) : null}

      <AppText variant="h3" style={styles.sec}>Status timeline</AppText>
      <Card>
        {timeline.map((t, i) => {
          const c = t.tone === 'error' ? colors.error : t.tone === 'neutral' ? colors.textMuted : t.state === 'active' ? colors.warning : colors.success;
          return (
            <View key={t.label} style={styles.tl}>
              <View style={styles.tlRail}>
                <Icon name={t.state === 'active' ? 'time-outline' : t.tone === 'error' ? 'close-circle-outline' : 'checkmark-circle-outline'} size={24} color={c} />
                {i < timeline.length - 1 ? <View style={styles.tlLine} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: i < timeline.length - 1 ? spacing.lg : 0 }}>
                <AppText variant="smallStrong">{t.label}</AppText>
                <AppText variant="caption">{t.sub}</AppText>
              </View>
            </View>
          );
        })}
      </Card>

      {cancelError ? <AppText variant="caption" color={colors.error} style={{ marginTop: spacing.md }} accessibilityLiveRegion="polite">{cancelError}</AppText> : null}

      <ConfirmDialog
        visible={confirm}
        title="Cancel this request?"
        message={`${leave.ref} will be withdrawn and will no longer be waiting for approval.`}
        confirmLabel="Yes, cancel request"
        cancelLabel="Keep request"
        destructive
        onCancel={() => setConfirm(false)}
        onConfirm={async () => {
          if (busy) return;
          setBusy(true); setCancelError(null);
          try { await cancelLeave(leave.id); } catch (e) {
            if (e.status !== 401) setCancelError(e.message || 'Could not cancel this request.');
            if (e.status === 409) loadLeave(); // HR already decided: show the real status
          }
          setBusy(false); setConfirm(false);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  sec: { marginTop: spacing.xl, marginBottom: spacing.sm },
  tl: { flexDirection: 'row', gap: spacing.md },
  tlRail: { alignItems: 'center', width: 24 },
  tlLine: { flex: 1, width: 1.5, backgroundColor: colors.border, marginVertical: 2 },
});
