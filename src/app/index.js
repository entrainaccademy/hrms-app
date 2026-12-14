import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '../components';
import { colors, spacing } from '../theme';
import { useApp } from '../context/AppContext';

// 1. Splash
export default function Splash() {
  const { user, booting } = useApp();
  const [minElapsed, setMinElapsed] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMinElapsed(true), 1800);
    return () => clearTimeout(t);
  }, []);
  // Wait for the saved session check to finish (and the minimum splash time) before leaving.
  useEffect(() => {
    if (minElapsed && !booting) router.replace(user ? '/(tabs)' : '/login');
  }, [minElapsed, booting, user]);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <View style={styles.mark} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <AppText style={styles.markText}>M</AppText>
          </View>
          <AppText style={styles.word} accessibilityRole="header">MIREVA</AppText>
          <View style={styles.rule} />
          <AppText style={styles.sub}>STAFF</AppText>
        </View>
        <View style={styles.bottom}>
          <ActivityIndicator color={colors.onPrimaryMuted} />
          <AppText variant="caption" color={colors.onPrimaryMuted} style={{ marginTop: spacing.md }}>Employee attendance & HR</AppText>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.primary },
  safe: { flex: 1, alignItems: 'center', justifyContent: 'space-between' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  mark: { width: 84, height: 84, borderRadius: 24, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.55)', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xl },
  markText: { fontSize: 44, lineHeight: 52, fontWeight: '300', color: colors.onPrimary },
  word: { fontSize: 34, lineHeight: 42, fontWeight: '600', letterSpacing: 8, color: colors.onPrimary, paddingLeft: 8 },
  rule: { width: 36, height: 2, backgroundColor: colors.secondary, marginVertical: spacing.md },
  sub: { fontSize: 14, lineHeight: 20, letterSpacing: 6, fontWeight: '500', color: colors.onPrimaryMuted, paddingLeft: 6 },
  bottom: { alignItems: 'center', paddingBottom: spacing.xxxl },
});
