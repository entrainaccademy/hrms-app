import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Avatar, Card, Header, HeaderIconButton, InfoRow, ListRow, Screen, SectionHeader, StatusBadge } from '../../components';
import { colors, spacing } from '../../theme';
import { useApp } from '../../context/AppContext';
import { formatShortDate, parseISODate } from '../../utils/date';

// 17. Employee profile
export default function Profile() {
  const { user, faceRegistered } = useApp();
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
          title="Selfie check-in"
          subtitle={faceRegistered ? 'Setup completed on this device' : 'Not set up yet'}
          right={<StatusBadge label={faceRegistered ? 'Ready' : 'Required'} tone={faceRegistered ? 'success' : 'warning'} />}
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
