import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Button, DatePickerModal, Header, Icon, Input, Screen } from '../components';
import { colors, radius, spacing } from '../theme';
import { formatShortDate, parseISODate, startOfDay } from '../utils/date';

// "HH:MM" (24-hour) -> minutes since midnight, or null when it isn't a valid time
const toMinutes = (t) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim());
  if (!m) return null;
  const h = Number(m[1]); const min = Number(m[2]);
  return h > 23 || min > 59 ? null : h * 60 + min;
};
// Adds the colon while typing: "0930" -> "09:30"
const maskTime = (v) => {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
};

// Attendance request (missed / wrong punch). The form and its checks are ready; nothing is sent yet because the
// HRMS attendance-request endpoint is not connected. When it is, replace the `submit` body with the API call.
export default function AttendanceRequest() {
  const { date: dateParam } = useLocalSearchParams(); // set when opened from a day's details
  const [date, setDate] = useState(() => (dateParam ? parseISODate(String(dateParam)) : null));
  const [inTime, setInTime] = useState('');
  const [outTime, setOutTime] = useState('');
  const [reason, setReason] = useState('');
  const [picker, setPicker] = useState(false);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const clear = (k) => setErrors((e) => ({ ...e, [k]: undefined }));

  const submit = () => {
    const e = {};
    if (!date) e.date = 'Select the date';
    const a = toMinutes(inTime); const b = toMinutes(outTime);
    if (!inTime.trim() && !outTime.trim()) e.inTime = 'Enter a check-in or check-out time';
    if (inTime.trim() && a === null) e.inTime = 'Use HH:MM, e.g. 09:30';
    if (outTime.trim() && b === null) e.outTime = 'Use HH:MM, e.g. 18:00';
    if (a !== null && b !== null && b <= a) e.outTime = 'Check-out must be after check-in';
    if (reason.trim().length < 5) e.reason = 'Please add a short reason (at least 5 characters)';
    if (reason.trim().length > 500) e.reason = 'Reason is too long (maximum 500 characters)';
    setErrors(e);
    setNotice(null);
    if (Object.keys(e).length) return;
    setNotice("Attendance requests aren't connected to the HRMS yet, so nothing was sent. Please contact HR for now.");
  };

  return (
    <Screen
      header={<Header title="Attendance request" />}
      footer={<Button title="Submit request" icon="paper-plane-outline" onPress={submit} />}
    >
      <AppText variant="small" style={{ marginBottom: spacing.lg }}>Missed or wrong punch? Tell HR the correct time and why.</AppText>

      <AppText variant="smallStrong" style={{ marginBottom: spacing.sm }}>Date</AppText>
      <Pressable onPress={() => setPicker(true)} accessibilityRole="button" accessibilityLabel={`Date: ${date ? formatShortDate(date) : 'not selected'}`} style={[styles.dateBtn, errors.date && { borderColor: colors.error }]}>
        <Icon name="calendar-outline" size={20} color={colors.textMuted} />
        <AppText variant="small" color={date ? colors.text : colors.placeholder} style={{ flex: 1 }}>{date ? formatShortDate(date) : 'Select date'}</AppText>
      </Pressable>
      {errors.date ? <AppText variant="caption" color={colors.error} style={{ marginTop: spacing.xs }}>{errors.date}</AppText> : null}

      <View style={styles.times}>
        <Input style={{ flex: 1 }} label="Check-in time" icon="log-in-outline" placeholder="HH:MM" keyboardType="number-pad" maxLength={5} value={inTime} onChangeText={(t) => { setInTime(maskTime(t)); clear('inTime'); clear('outTime'); }} error={errors.inTime} />
        <Input style={{ flex: 1 }} label="Check-out time" icon="log-out-outline" placeholder="HH:MM" keyboardType="number-pad" maxLength={5} value={outTime} onChangeText={(t) => { setOutTime(maskTime(t)); clear('outTime'); }} error={errors.outTime} />
      </View>
      <AppText variant="caption" style={{ marginTop: spacing.xs }}>24-hour format, e.g. 09:30 or 18:00</AppText>

      <Input label="Reason" placeholder="Why do you need this correction?" multiline value={reason} onChangeText={(t) => { setReason(t); clear('reason'); }} error={errors.reason} style={{ marginTop: spacing.lg }} />

      {notice ? (
        <View style={styles.notice} accessibilityLiveRegion="polite">
          <Icon name="information-circle-outline" size={18} color={colors.warning} />
          <AppText variant="caption" color={colors.warning} style={{ flex: 1 }}>{notice}</AppText>
        </View>
      ) : null}

      <DatePickerModal
        visible={picker}
        title="Date"
        value={date}
        maxDate={startOfDay(new Date())}
        onClose={() => setPicker(false)}
        onSelect={(d) => { setDate(d); setPicker(false); clear('date'); }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  dateBtn: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 52, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.card, paddingHorizontal: spacing.md },
  times: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, backgroundColor: colors.warningSoft, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.lg },
});
