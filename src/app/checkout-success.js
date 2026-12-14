import { router } from 'expo-router';
import { Button, ResultView, Screen } from '../components';
import { colors, spacing } from '../theme';
import { useApp } from '../context/AppContext';
import { shift, workLocation } from '../data/mock';
import { formatDuration, formatTime, minutesBetween } from '../utils/date';

// 9. Check-out success
export default function CheckOutSuccess() {
  const { today } = useApp();
  const out = today.checkOut || new Date();
  const inn = today.checkIn || out;
  const end = new Date(out.getFullYear(), out.getMonth(), out.getDate(), shift.endHour, shift.endMinute);
  const diff = minutesBetween(end, out); // + overtime, - early
  return (
    <Screen
      footer={(<>
        <Button title="Back to home" onPress={() => router.replace('/(tabs)')} />
        <Button title="View attendance" variant="secondary" onPress={() => router.replace('/(tabs)/attendance')} />
      </>)}
    >
      <ResultView
        title="Checked out successfully"
        headlineLabel="Check-out time"
        headline={formatTime(out)}
        badge={diff < -5 ? { label: `Left ${formatDuration(-diff)} early`, tone: 'warning' } : diff > 5 ? { label: `Overtime ${formatDuration(diff)}`, tone: 'info' } : { label: 'Shift completed', tone: 'success' }}
        rows={[
          { label: 'Check-in', value: formatTime(inn) },
          { label: 'Check-out', value: formatTime(out) },
          { label: 'Total hours', value: formatDuration(minutesBetween(inn, out)) },
          { label: 'Location', value: workLocation.name },
          { label: 'Verification', value: 'Face verified', color: colors.success },
        ]}
      />
    </Screen>
  );
}

