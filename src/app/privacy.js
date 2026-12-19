import { View } from 'react-native';
import { AppText, Card, Header, Icon, Screen } from '../components';
import { colors, spacing } from '../theme';

const ITEMS = [
  ['location-outline', 'Your location', 'Read only when you check in or out, to confirm you are at your workplace. The app does not track you in the background.'],
  ['camera-outline', 'Your face photo and selfies', 'The live selfie taken at check-in and check-out, and the face photo you register, are sent to the HRMS so your identity can be verified. HR reviews the face photo.'],
  ['person-outline', 'Your account details', 'Your name, employee ID, email, phone, department and joining date come from the HRMS and are shown only to you in the app.'],
  ['document-text-outline', 'Attendance, leave and salary slips', 'These are kept in the HRMS. The app only displays them and sends your leave requests and attendance.'],
  ['image-outline', 'Your profile photo', 'The profile photo you choose is stored only on this phone. It is not sent to the HRMS.'],
  ['finger-print-outline', 'App lock', 'Fingerprint and face checks are handled by your phone. Mireva Staff never receives or stores your biometric data.'],
  ['key-outline', 'Sign-in', 'Your sign-in is kept in your phone’s secure storage until you log out.'],
];

// Privacy policy
export default function Privacy() {
  return (
    <Screen header={<Header title="Privacy policy" />}>
      <AppText variant="small">This is a summary of how the Mireva Staff app uses your information. Your organisation’s full privacy policy is held by HR.</AppText>
      <Card padded={false} style={{ marginTop: spacing.lg }}>
        {ITEMS.map(([icon, title, body], i) => (
          <View key={title} style={{ flexDirection: 'row', gap: spacing.md, padding: spacing.lg, borderBottomWidth: i === ITEMS.length - 1 ? 0 : 1, borderBottomColor: colors.border }}>
            <Icon name={icon} size={22} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <AppText variant="bodyStrong">{title}</AppText>
              <AppText variant="small" style={{ marginTop: spacing.xs }}>{body}</AppText>
            </View>
          </View>
        ))}
      </Card>
      <AppText variant="caption" style={{ marginTop: spacing.lg }}>Questions about your data? Ask your HR administrator.</AppText>
    </Screen>
  );
}
