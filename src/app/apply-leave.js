import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Button, Card, DatePickerModal, EmptyState, Header, Icon, IconCircle, Input, Screen, SwitchRow } from '../components';
import { colors, radius, spacing } from '../theme';
import { useApp } from '../context/AppContext';
import { leaveTypes } from '../data/mock';
import { countLeaveDays, formatShortDate, startOfDay, toISODate } from '../utils/date';

// 12. Apply leave
export default function ApplyLeave() {
  const { balances, addLeave } = useApp();
  const [type, setType] = useState('casual');
  const [from, setFrom] = useState(null);
  const [to, setTo] = useState(null);
  const [half, setHalf] = useState(false);
  const [reason, setReason] = useState('');
  const [contact, setContact] = useState('');
  const [picker, setPicker] = useState(null); // 'from' | 'to'
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(null);

  const bal = balances.find((b) => b.id === type);
  const days = from && to ? countLeaveDays(from, to, half) : 0;
  const today = startOfDay(new Date());

  const submit = () => {
    const e = {};
    if (!from) e.from = 'Select a start date';
    if (!to) e.to = 'Select an end date';
    if (from && to && to < from) e.to = 'End date cannot be before start date';
    if (from && to && to >= from && days === 0) e.to = 'Selected dates only include a weekly off';
    if (days > bal.remaining) e.days = `You only have ${bal.remaining} day(s) of ${bal.label.toLowerCase()} left`;
    if (reason.trim().length < 5) e.reason = 'Please add a short reason (at least 5 characters)';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSubmitting(true);
    setTimeout(() => {
      const item = addLeave({ type, from: toISODate(from), to: toISODate(to), days, halfDay: half, reason: reason.trim(), contact });
      setSubmitting(false);
      setCreated(item);
    }, 1000);
  };

  if (created) {
    return (
      <Screen
        footer={(<>
          <Button title="View request" onPress={() => router.replace(`/leave/${created.id}`)} />
          <Button title="Back to leave" variant="secondary" onPress={() => router.replace('/(tabs)/leave')} />
        </>)}
      >
        <EmptyState icon="checkmark-circle-outline" tone="success" title="Request submitted" message={`Your leave request ${created.id} has been sent to your manager for approval.`} style={{ marginTop: spacing.huge }} />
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
      <View style={{ gap: spacing.sm }}>
        {balances.map((b) => {
          const on = b.id === type;
          return (
            <Pressable key={b.id} onPress={() => setType(b.id)} accessibilityRole="radio" accessibilityState={{ selected: on }} style={[styles.type, on && styles.typeOn]}>
              <IconCircle name={b.icon} size={38} />
              <View style={{ flex: 1 }}>
                <AppText variant="bodyStrong">{b.label}</AppText>
                <AppText variant="caption">{b.remaining} day(s) available</AppText>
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
        <SwitchRow icon="partly-sunny-outline" title="Half day" subtitle="Applies to the last day selected" value={half} onValueChange={setHalf} last />
      </Card>

      <Card style={[styles.total, errors.days && { backgroundColor: colors.errorSoft }]}>
        <AppText variant="small" color={errors.days ? colors.error : colors.textMuted}>{errors.days || 'Total leave days (Sundays excluded)'}</AppText>
        <AppText variant="h2" color={errors.days ? colors.error : colors.text}>{days}</AppText>
      </Card>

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
