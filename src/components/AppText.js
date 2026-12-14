import { Text } from 'react-native';
import { typography } from '../theme';

export default function AppText({ variant = 'body', color, align, style, children, ...rest }) {
  return (
    <Text
      maxFontSizeMultiplier={1.35}
      style={[typography[variant], color && { color }, align && { textAlign: align }, style]}
      {...rest}
    >
      {children}
    </Text>
  );
}
