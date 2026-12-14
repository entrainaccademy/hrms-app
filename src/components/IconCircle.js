import { View } from 'react-native';
import Icon from './Icon';
import { tones } from './tones';

export default function IconCircle({ name, tone = 'primary', size = 44, iconSize, style }) {
  const t = tones[tone] || tones.primary;
  return (
    <View
      style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }, style]}
    >
      <Icon name={name} size={iconSize || Math.round(size * 0.5)} color={t.fg} />
    </View>
  );
}
