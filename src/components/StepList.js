import { ActivityIndicator, StyleSheet, View } from 'react-native';
import AppText from './AppText';
import Icon from './Icon';
import { colors, spacing } from '../theme';

// steps: [{ label, state: 'done' | 'active' | 'pending' | 'error' }]
export default function StepList({ steps }) {
  return (
    <View style={{ gap: spacing.md }}>
      {steps.map((s) => (
        <View key={s.label} style={styles.row}>
          <View style={styles.icon}>
            {s.state === 'done' ? <Icon name="checkmark-circle-outline" size={24} color={colors.success} />
              : s.state === 'error' ? <Icon name="close-circle-outline" size={24} color={colors.error} />
              : s.state === 'active' ? <ActivityIndicator size="small" color={colors.primary} />
              : <Icon name="ellipse-outline" size={22} color={colors.borderStrong} />}
          </View>
          <AppText variant={s.state === 'pending' ? 'small' : 'bodyStrong'} color={s.state === 'error' ? colors.error : undefined}>{s.label}</AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { width: 28, alignItems: 'center' },
});
