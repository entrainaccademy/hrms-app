import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Button, Card, DatePickerModal, ErrorState, Header, Icon, IconCircle, Input, LoadingState, Screen, SwitchRow } from '../components';
import { colors, radius, spacing } from '../theme';
import { useApp } from '../context/AppContext';
import { formatShortDate, startOfDay, toISODate } from '../utils/date';
import { estimateLeaveDays, formatDays, typeIcon, typeLabel } from '../utils/leave';

// 12. Apply leave
export default function ApplyLeave() {
  const { leaveTypes, leaveStatus, loadLeave, applyLeave, showSnack } = useApp();
  const types = leaveTypes.filter((t) => t.isActive !== false);
  const [picked, setPicked] = useState(null);
  const type = picked; // the employee must choose a leave type
  const pickedType = types.find((t) => t._id === type);
  const [from, setFrom] = useState(null);
  const [to, setTo] = useState(null);
  const [half, setHalf] = useState(false);
  const [reason, setReason] = useState('');
  const [contact, setContact] = useState('');
  const [picker, setPicker] = useState(null); // 'from' | 'to'
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [typeOpen, setTypeOpen] = useState(false);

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
      await applyLeave({ leaveType: type, startDate: toISODate(from), endDate: toISODate(to), reason: fullReason, ...(half ? { endSession: 'forenoon' } : {}) });
      showSnack('Leave request has been submitted');
      router.back();
    } catch (err) {
      if (err.status !== 401) setErrors({ api: err.message || 'Could not send your request. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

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
      {types.length ? (
        <>
          <Pressable onPress={() => setTypeOpen((o) => !o)} accessibilityRole="button" accessibilityLabel={`Leave type: ${pickedType ? typeLabel(pickedType.name) : 'not selected'}`} accessibilityState={{ expanded: typeOpen }} style={[styles.dateBtn, errors.api && !type && { borderColor: colors.error }]}>
            {pickedType ? <IconCircle name={typeIcon(pickedType.name)} size={30} /> : <Icon name="list-outline" size={20} color={colors.textMuted} />}
            <AppText variant="body" color={pickedType ? colors.text : colors.placeholder} style={{ flex: 1 }}>{pickedType ? typeLabel(pickedType.name) : 'Choose leave type'}</AppText>
            <Icon name={typeOpen ? 'chevron-up-outline' : 'chevron-down-outline'} size={18} color={colors.textMuted} />
          </Pressable>
          {typeOpen ? (
            <View style={styles.menu}>
              {types.map((b, i) => {
                const on = b._id === type;
                return (
                  <Pressable key={b._id} onPress={() => { setPicked(b._id); setTypeOpen(false); setErrors((e) => ({ ...e, api: undefined })); }} accessibilityRole="radio" accessibilityState={{ selected: on }} style={[styles.option, i > 0 && styles.optionDivider]}>
                    <IconCircle name={typeIcon(b.name)} size={34} />
                    <View style={{ flex: 1 }}>
                      <AppText variant="bodyStrong">{typeLabel(b.name)}</AppText>
                      <AppText variant="caption">{b.isPaid === false ? 'Unpaid (loss of pay)' : 'Paid leave'}</AppText>
                    </View>
                    {on ? <Icon name="checkmark-outline" size={20} color={colors.primary} /> : null}
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </>
      ) : null}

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
  menu: { marginTop: spacing.xs, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, overflow: 'hidden' },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, minHeight: 56 },
  optionDivider: { borderTopWidth: 1, borderTopColor: colors.border },
  type: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, minHeight: 64 },
  typeOn: { borderColor: colors.primary, borderWidth: 1.5 },
  dates: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xl },
  dateBtn: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 52, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.card, paddingHorizontal: spacing.md },
  total: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, marginTop: spacing.lg },
});
