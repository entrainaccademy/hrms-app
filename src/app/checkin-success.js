import { router } from 'expo-router';
import { Button, ResultView, Screen } from '../components';
import { useApp } from '../context/AppContext';
import { formatLongDate, formatTime } from '../utils/date';
import { formatDistance } from '../utils/geo';

// 8. Check-in success (real data from the check-in response)
export default function CheckInSuccess() {
  const { todayRecord } = useApp();
  const at = todayRecord?.checkIn || new Date();
  const rows = [
    { label: 'Date', value: formatLongDate(at) },
    { label: 'Workplace', value: todayRecord?.workplaceName || '—' },
    ...(todayRecord?.distanceMeters != null ? [{ label: 'Distance', value: formatDistance(todayRecord.distanceMeters) }] : []),
    { label: 'Selfie', value: 'Received' },
  ];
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
        badge={todayRecord?.isLate ? { label: 'Marked late', tone: 'warning' } : { label: 'On time', tone: 'success' }}
        rows={rows}
      />
    </Screen>
  );
}
