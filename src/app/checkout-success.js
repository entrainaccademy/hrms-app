import { router } from 'expo-router';
import { Button, ResultView, Screen } from '../components';
import { useApp } from '../context/AppContext';
import { formatDuration, formatTime, minutesBetween } from '../utils/date';

// 9. Check-out success (real data from the check-out response)
export default function CheckOutSuccess() {
  const { todayRecord } = useApp();
  const out = todayRecord?.checkOut || new Date();
  const inn = todayRecord?.checkIn || out;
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
        badge={{ label: 'Day completed', tone: 'success' }}
        rows={[
          { label: 'Check-in', value: formatTime(inn) },
          { label: 'Check-out', value: formatTime(out) },
          { label: 'Total hours', value: formatDuration(minutesBetween(inn, out)) },
          { label: 'Workplace', value: todayRecord?.workplaceName || '—' },
          { label: 'Selfie', value: 'Received' },
        ]}
      />
    </Screen>
  );
}
