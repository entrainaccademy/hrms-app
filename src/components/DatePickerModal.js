import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import AppText from './AppText';
import Button from './Button';
import CalendarGrid from './CalendarGrid';
import { colors, radius, spacing } from '../theme';
import { addMonths, startOfDay, startOfMonth } from '../utils/date';

// Dependency-free date picker built on CalendarGrid.
export default function DatePickerModal({ visible, title = 'Select date', value, minDate, maxDate, onSelect, onClose }) {
  const [month, setMonth] = useState(startOfMonth(value || new Date()));
  const [picked, setPicked] = useState(value || null);

  useEffect(() => {
    if (visible) {
      setMonth(startOfMonth(value || minDate || new Date()));
      setPicked(value || null);
    }
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const min = minDate ? startOfDay(minDate) : null;
  const max = maxDate ? startOfDay(maxDate) : null;
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close date picker">
        <Pressable style={styles.sheet} onPress={() => {}} accessibilityViewIsModal>
          <View style={styles.grab} />
          <AppText variant="h2" style={{ marginBottom: spacing.lg }}>{title}</AppText>
          <CalendarGrid
            month={month}
            onMonthChange={(d) => setMonth((m) => addMonths(m, d))}
            selected={picked}
            onSelect={setPicked}
            getMeta={(d) => ({ disabled: (min ? d < min : false) || (max ? d > max : false) })}
            canGoPrev={!min || addMonths(month, -1) >= startOfMonth(min)}
          />
          <View style={styles.actions}>
            <Button title="Confirm date" disabled={!picked} onPress={() => onSelect(picked)} />
            <Button title="Cancel" variant="ghost" onPress={onClose} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: 520, backgroundColor: colors.card, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.xl, paddingBottom: spacing.xxl },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, marginBottom: spacing.lg },
  actions: { marginTop: spacing.lg, gap: spacing.xs },
});
