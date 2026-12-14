import { StyleSheet, View } from 'react-native';
import AppText from './AppText';
import Card from './Card';
import Icon from './Icon';
import StatusBadge from './StatusBadge';
import { InfoRow } from './ListRow';
import { colors, spacing } from '../theme';

// Full-width success summary used by check-in and check-out confirmation screens.
export default function ResultView({ title, headline, headlineLabel, badge, rows }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.circle} accessible accessibilityLabel="Success">
        <Icon name="checkmark-outline" size={52} color={colors.success} />
      </View>
      <AppText variant="h1" align="center" style={styles.title} accessibilityRole="header" accessibilityLiveRegion="polite">{title}</AppText>
      <AppText variant="small" align="center" style={{ marginTop: spacing.lg }}>{headlineLabel}</AppText>
      <AppText variant="display" align="center">{headline}</AppText>
      {badge ? <View style={{ marginTop: spacing.md }}><StatusBadge label={badge.label} tone={badge.tone} /></View> : null}
      <Card padded={false} style={styles.card}>
        {rows.map((r, i) => <InfoRow key={r.label} label={r.label} value={r.value} valueColor={r.color} last={i === rows.length - 1} />)}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingTop: spacing.xxxl },
  circle: { width: 104, height: 104, borderRadius: 52, borderWidth: 2, borderColor: colors.success, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' },
  title: { marginTop: spacing.xl },
  card: { alignSelf: 'stretch', marginTop: spacing.xxl },
});
