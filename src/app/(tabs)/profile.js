import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Avatar, Card, Header, HeaderIconButton, InfoRow, ListRow, Screen, SectionHeader, StatusBadge } from '../../components';
import { spacing } from '../../theme';
import { useApp } from '../../context/AppContext';
import { formatShortDate, parseISODate } from '../../utils/date';

// 17. Employee profile
export default function Profile() {
  const { user, faceRegistered, enrollment } = useApp();
  const es = enrollment.state;
  const face = es === 'approved' ? { title: 'Face profile', sub: 'Approved by HR', label: 'Approved', tone: 'success' }
    : es === 'pending' ? { title: 'Face profile', sub: 'Awaiting HR approval', label: 'Pending', tone: 'warning' }
    : es === 'rejected' ? { title: 'Face profile', sub: 'Not approved. Tap to take a new photo', label: 'Rejected', tone: 'error' }
    : es === 'none' ? { title: 'Face profile', sub: 'Not registered yet', label: 'Required', tone: 'warning' }
    : { title: 'Selfie check-in', sub: faceRegistered ? 'Setup completed on this device' : 'Not set up yet', label: faceRegistered ? 'Ready' : 'Required', tone: faceRegistered ? 'success' : 'warning' };
  return (
    <Screen
      edges={['top']}
      header={<Header large title="Profile" right={<HeaderIconButton name="settings-outline" label="Settings" onPress={() => router.push('/settings')} />} />}
    >
      <Card style={styles.head}>
        <Avatar name={user.name} size={84} />
        <AppText variant="h2" style={{ marginTop: spacing.md }}>{user.name}</AppText>
        <AppText variant="small">{user.role}</AppText>
        <View style={{ marginTop: spacing.md }}><StatusBadge label={`ID ${user.id}`} tone="info" /></View>
      </Card>

      <SectionHeader title="Employment" />
      <Card padded={false}>
        <InfoRow label="Department" value={user.department} />
        <InfoRow label="Work location" value={user.location} />
        <InfoRow label="Reporting manager" value={user.manager} />
        <InfoRow label="Employment type" value={user.employmentType} />
        <InfoRow label="Joined on" value={user.joinedOn ? formatShortDate(parseISODate(user.joinedOn)) : '—'} last />
      </Card>

      <SectionHeader title="Contact" />
      <Card padded={false}>
        <InfoRow label="Email" value={user.email} />
        <InfoRow label="Phone" value={user.phone} last />
      </Card>

      <SectionHeader title="Security" />
      <Card padded={false}>
        <ListRow
          icon="scan-outline"
          title={face.title}
          subtitle={face.sub}
          right={<StatusBadge label={face.label} tone={face.tone} />}
          onPress={() => router.push('/face-register')}
          last
        />
      </Card> 

      <SectionHeader title="More" />
      <Card padded={false}>
        <ListRow icon="wallet-outline" title="Salary slips" onPress={() => router.push('/salary')} />
        <ListRow icon="time-outline" title="Shift details" onPress={() => router.push('/shift')} />
        <ListRow icon="notifications-outline" title="Notifications" onPress={() => router.push('/notifications')} />
        <ListRow icon="settings-outline" title="Settings" onPress={() => router.push('/settings')} last />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({ head: { alignItems: 'center', paddingVertical: spacing.xl } });
