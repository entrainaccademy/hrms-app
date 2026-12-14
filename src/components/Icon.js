import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

// Outline icon wrapper. Pass Ionicons names ending in "-outline".
export default function Icon({ name, size = 22, color = colors.text, style }) {
  return <Ionicons name={name} size={size} color={color} style={style} accessible={false} />;
}
