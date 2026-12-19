import { Image, View } from 'react-native';
import AppText from './AppText';
import { colors } from '../theme';

export default function Avatar({ name = '', size = 48, inverse = false, uri = null }) {
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  if (uri) {
    return <Image source={{ uri }} accessibilityLabel={`Profile photo of ${name}`} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.border }} />;
  }
  return (
    <View
      accessibilityLabel={`Profile photo placeholder for ${name}`}
      style={{
        width: size, height: size, borderRadius: size / 2,
        backgroundColor: inverse ? colors.onPrimary : colors.primary,
        alignItems: 'center', justifyContent: 'center',
      }}
    >
      <AppText variant="h3" color={inverse ? colors.primary : colors.onPrimary} style={{ fontSize: Math.round(size * 0.36), lineHeight: Math.round(size * 0.46) }}>
        {initials}
      </AppText>
    </View>
  );
}
