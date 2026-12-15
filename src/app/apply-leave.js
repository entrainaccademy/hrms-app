import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Button, Card, DatePickerModal, EmptyState, ErrorState, Header, Icon, IconCircle, Input, LoadingState, Screen, SwitchRow } from '../components';
import { colors, radius, spacing } from '../theme';
import { useApp } from '../context/AppContext';
import { formatShortDate, startOfDay, toISODate } from '../utils/date';
import { estimateLeaveDays, formatDays, typeIcon, typeLabel } from '../utils/leave';

// 12. Apply leave
export default function ApplyLeave() {
  const { leaveTypes, leaveStatus, loadLeave, applyLeave } = useApp();
  const types = leaveTypes.filter((t) => t.isActive !== false);
  const [picked, setPicked] = useState(null);
  const type = picked || (types.length ? types[0]._id : null); // the first type is preselected
  const [from, setFrom] = useState(null);
  const [to, setTo] = useState(null);
  const [half, setHalf] = useState(false);
  const [reason, setReason] = useState('');
  const [contact, setContact] = useState('');
  const [picker, setPicker] = useState(null); // 'from' | 'to'
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(null);

  const days = from && to ? estimateLeaveDays(from, to, half) : 0;
  const today = startOfDay(new Date());

  const submit = async () => {
    const e = {};
    if (!type) e.api = 'Choose a leave type';
    if (!from) e.from = 'Select a start date';
    if (!to) e.to = 'Select an end date';
    if (from && to && to < from) e.to = 'End date cannot be before start date';
    if (reason.trim().length < 5) e.reason = 'Please add a short reason (at least 5 characters)';
    // The contact number has no field in the HRMS, so it travels with the reason (limit: 1000 characters)
    const fullReason = contact.trim() ? `${reason.trim()}\nContact during leave: ${contact.trim()}` : reason.trim();
    if (fullReason.length > 1000) e.reason = 'Reason is too long (maximum 1000 characters)';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSubmitting(true);
    try {
      // A half day ends at midday of the last day selected (the HRMS allows one session for a single date)
      const item = await applyLeave({ leaveType: type, startDate: toISODate(from), endDate: toISODate(to), reason: fullReason, ...(half ? { endSession: 'forenoon' } : {}) });
      setCreated(item);
    } catch (err) {
      if (err.status !== 401) setErrors({ api: err.message || 'Could not send your request. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (created) {
    return (
      <Screen
        footer={(<>
          <Button title="View request" onPress={() => router.replace(`/leave/${created.id}`)} />
          <Button title="Back to leave" variant="secondary" onPress={() => router.replace('/(tabs)/leave')} />
        </>)}
      >
        <EmptyState icon="checkmark-circle-outline" tone="success" title="Request submitted" message={`Your leave request ${created.ref} (${formatDays(created.days)} day${created.days === 1 ? '' : 's'}) has been sent for approval.`} style={{ marginTop: spacing.huge }} />
      </Screen>
    );
  }

  const dateField = (key, label, value) => (
    <View style={{ flex: 1 }}>
      <AppText variant="smallStrong" style={{ marginBottom: spacing.sm }}>{label}</AppText>
      <Pressable onPress={() => setPicker(key)} accessibilityRole="button" accessibilityLabel={`${label}: ${value ? formatShortDate(value) : 'not selected'}`} style={[styles.dateBtn, errors[key] && { borderColor: colors.error }]}>
        <Icon name="calendar-outline" size={20} color={colors.textMuted} />
        <AppText variant="small" color={value ? colors.text : colors.placeholder} numberOfLines={1} style={{ flex: 1 }}>{value ? formatShortDate(value) : 'Select'}</AppText>
      </Pressable>
      {errors[key] ? <AppText variant="caption" color={colors.error} style={{ marginTop: spacing.xs }}>{errors[key]}</AppText> : null}
    </View>
  );

  return (
    <Screen
      header={<Header title="Apply for leave" />}
      footer={<Button title="Submit request" icon="paper-plane-outline" loading={submitting} onPress={submit} />}
    >
      <AppText variant="smallStrong" style={{ marginBottom: spacing.sm }}>Leave type</AppText>
      {leaveStatus.loading && !types.length ? <LoadingState label="Loading leave types…" /> : null}
      {!types.length && !leaveStatus.loading ? (
        <ErrorState title={leaveStatus.error ? "Couldn't load leave types" : 'No leave types available'} message={leaveStatus.error || 'HR has not set up any leave types yet.'} actionLabel="Try again" onAction={loadLeave} />
      ) : null}
      <View style={{ gap: spacing.sm }}>
        {types.map((b) => {
          const on = b._id === type;
          return (
            <Pressable key={b._id} onPress={() => setPicked(b._id)} accessibilityRole="radio" accessibilityState={{ selected: on }} style={[styles.type, on && styles.typeOn]}>
              <IconCircle name={typeIcon(b.name)} size={38} />
              <View style={{ flex: 1 }}>
                <AppText variant="bodyStrong">{typeLabel(b.name)}</AppText>
                <AppText variant="caption">{b.isPaid === false ? 'Unpaid (loss of pay)' : 'Paid leave'}</AppText>
              </View>
              <Icon name={on ? 'radio-button-on-outline' : 'radio-button-off-outline'} size={22} color={on ? colors.primary : colors.borderStrong} />
            </Pressable>
          );
        })}
      </View>

      <View style={styles.dates}>
        {dateField('from', 'From', from)}
        {dateField('to', 'To', to)}
      </View>

      <Card padded={false} style={{ marginTop: spacing.lg }}>
        <SwitchRow icon="partly-sunny-outline" title="Half day" subtitle="Last day is a half day (morning only)" value={half} onValueChange={setHalf} last />
      </Card>

      <Card style={[styles.total, errors.days && { backgroundColor: colors.errorSoft }]}>
        <AppText variant="small" color={errors.days ? colors.error : colors.textMuted}>{errors.days || 'Total leave days (calendar days)'}</AppText>
        <AppText variant="h2" color={errors.days ? colors.error : colors.text}>{formatDays(days)}</AppText>
      </Card>
      {errors.api ? <AppText variant="caption" color={colors.error} style={{ marginTop: spacing.sm }} accessibilityLiveRegion="polite">{errors.api}</AppText> : null}

      <Input label="Reason" placeholder="Briefly describe the reason for your leave" multiline value={reason} onChangeText={(t) => { setReason(t); if (errors.reason) setErrors((e) => ({ ...e, reason: undefined })); }} error={errors.reason} style={{ marginTop: spacing.lg }} />
      <Input label="Contact during leave (optional)" icon="call-outline" placeholder="Phone number" keyboardType="phone-pad" value={contact} onChangeText={setContact} style={{ marginTop: spacing.lg }} />

      <DatePickerModal
        visible={picker === 'from'}
        title="Start date"
        value={from}
        minDate={today}
        onClose={() => setPicker(null)}
        onSelect={(d) => { setFrom(d); if (!to || to < d) setTo(d); setPicker(null); setErrors((e) => ({ ...e, from: undefined, to: undefined, days: undefined })); }}
      />
      <DatePickerModal
        visible={picker === 'to'}
        title="End date"
        value={to}
        minDate={from || today}
        onClose={() => setPicker(null)}
        onSelect={(d) => { setTo(d); setPicker(null); setErrors((e) => ({ ...e, to: undefined, days: undefined })); }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  type: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, minHeight: 64 },
  typeOn: { borderColor: colors.primary, borderWidth: 1.5 },
  dates: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xl },
  dateBtn: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 52, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.card, paddingHorizontal: spacing.md },
  total: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, marginTop: spacing.lg },
});
