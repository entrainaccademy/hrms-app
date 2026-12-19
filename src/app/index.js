import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';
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
      <StatusBar style="dark" />
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode='contain' accessibilityLabel="Mireva" accessibilityRole="header" />
        </View>
        <View style={styles.bottom}>
          <ActivityIndicator color={colors.primary} />
          <AppText variant="caption" color={colors.textMuted} style={{ marginTop: spacing.md }}>Employee attendance & HR</AppText>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1, alignItems: 'center', justifyContent: 'space-between' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 120, height: 164 },
  sub: { fontSize: 14, lineHeight: 20, letterSpacing: 6, fontWeight: '400', color: colors.secondary, paddingLeft: 6, marginTop: spacing.lg },
  bottom: { alignItems: 'center', paddingBottom: spacing.xxxl },
});
