import { Image, Platform, View } from 'react-native';
import { AppText, Card, Header, InfoRow, Screen } from '../components';
import { colors, spacing } from '../theme';
import { API_BASE_URL, APP_VERSION } from '../config';

// About Mireva Staff
export default function About() {
  let host = '';
  try { host = new URL(API_BASE_URL).host; } catch { host = API_BASE_URL; }
  return (
    <Screen header={<Header title="About Mireva Staff" />}>
      <View style={{ alignItems: 'center', paddingVertical: spacing.xl }}>
        <Image source={require('../../assets/logo.png')} style={{ width: 84, height: 115 }} resizeMode="contain" accessible={false} />
        <AppText variant="h2" style={{ marginTop: spacing.lg }}>Mireva Staff</AppText>
        <AppText variant="small" color={colors.textMuted}>Employee attendance & HR</AppText>
      </View>
      <Card padded={false}>
        <InfoRow label="Version" value={APP_VERSION} />
        <InfoRow label="Device" value={`${Platform.OS === 'ios' ? 'iOS' : Platform.OS === 'android' ? 'Android' : Platform.OS} ${Platform.Version}`} />
        <InfoRow label="Connected to" value={host} last />
      </Card>
      <AppText variant="caption" align="center" style={{ marginTop: spacing.xl }}>Mireva Staff works with your organisation’s HRMS.</AppText>
    </Screen>
  );
}
