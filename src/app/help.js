import { View } from 'react-native';
import { AppText, Card, Header, Icon, Screen, SectionHeader } from '../components';
import { colors, spacing } from '../theme';

const FAQ = [
  ['I can\'t check in', 'Check that location and internet are on, you are inside the workplace radius, and your face photo is approved by HR. The check-in then asks for a live selfie.'],
  ['My face photo is pending or rejected', 'HR reviews each face photo. If it was rejected, open Profile, then Face profile, and take a new photo in good light.'],
  ['I forgot my password', 'Please contact your HR administrator. They can reset it for you.'],
  ['My leave request is still pending', 'It stays pending until HR approves or rejects it. You can cancel a pending request from its details screen.'],
  ['My salary slip is missing', 'Salary slips appear here after HR publishes them for the month.'],
  ['My attendance looks wrong', 'Tell your HR administrator the date and what was wrong, so they can correct it.'],
];

// Help & support
export default function Help() {
  return (
    <Screen header={<Header title="Help & support" />}>
      <Card style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' }}>
        <Icon name="people-outline" size={24} color={colors.primary} />
        <View style={{ flex: 1 }}>
          <AppText variant="bodyStrong">Need a hand?</AppText>
          <AppText variant="small" style={{ marginTop: spacing.xs }}>Contact your HR administrator for password resets, leave, attendance corrections and salary questions.</AppText>
        </View>
      </Card>

      <SectionHeader title="Common questions" />
      <Card padded={false}>
        {FAQ.map(([q, a], i) => (
          <View key={q} style={{ padding: spacing.lg, borderBottomWidth: i === FAQ.length - 1 ? 0 : 1, borderBottomColor: colors.border }}>
            <AppText variant="bodyStrong">{q}</AppText>
            <AppText variant="small" style={{ marginTop: spacing.xs }}>{a}</AppText>
          </View>
        ))}
      </Card>
    </Screen>
  );
}
