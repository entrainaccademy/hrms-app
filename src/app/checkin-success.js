import { router } from 'expo-router';
import { Button, ResultView, Screen } from '../components';
import { colors, spacing } from '../theme';
import { useApp } from '../context/AppContext';
import { shift, workLocation } from '../data/mock';
import { formatLongDate, formatTime, minutesBetween } from '../utils/date';

// 8. Check-in success
export default function CheckInSuccess() {
  const { today } = useApp();
  const at = today.checkIn || new Date();
  const limit = new Date(at.getFullYear(), at.getMonth(), at.getDate(), shift.startHour, shift.startMinute + shift.graceMinutes);
  const late = Math.max(0, minutesBetween(limit, at));
  return (
    <Screen
      footer={(<>
        <Button title="Back to home" onPress={() => router.replace('/(tabs)')} />
        <Button title="View attendance" variant="secondary" onPress={() => router.replace('/(tabs)/attendance')} />
      </>)}
    >
      <ResultView
        title="Checked in successfully"
        headlineLabel="Check-in time"
        headline={formatTime(at)}
        badge={late ? { label: `Late by ${late} min`, tone: 'warning' } : { label: 'On time', tone: 'success' }}
        rows={[
          { label: 'Date', value: formatLongDate(at) },
          { label: 'Shift', value: `${shift.startLabel} – ${shift.endLabel}` },
          { label: 'Location', value: workLocation.name },
          { label: 'Verification', value: 'Face verified', color: colors.success },
        ]}
      />
    </Screen>
  );
}

