import { useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Button, Icon, Input, Screen } from '../components';
import { colors, radius, spacing } from '../theme';
import { useApp } from '../context/AppContext';

// 2. Employee login (POST /api/auth/login with email + password)
export default function Login() {
  const { login, authNotice, setAuthNotice } = useApp();
  const [empId, setEmpId] = useState(''); // email address
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [loading, setLoading] = useState(false);
  const pwRef = useRef(null);

  const submit = () => {
    const e = {};
    if (!empId.trim()) e.empId = 'Enter your email address';
    else if (!/^\S+@\S+\.\S+$/.test(empId.trim())) e.empId = 'Enter a valid email address';
    if (!password) e.password = 'Enter your password';
    else if (password.length < 6) e.password = 'Password must be at least 6 characters';
    setErrors(e);
    setFormError(null);
    setAuthNotice(null);
    if (Object.keys(e).length) return;
    setLoading(true);
    login(empId, password)
      .then(() => router.replace('/(tabs)'))
      .catch((err) => {
        setFormError(err.status === 401 ? 'Invalid email or password. Please try again.' : err.message);
      })
      .finally(() => setLoading(false));
  };

  return (
    <View style={styles.root}>
      <Image source={require('../../assets/logo-mark.png')} style={styles.watermark} resizeMode="contain" accessible={false} />
      <Screen edges={['top', 'bottom']} backgroundColor="transparent" contentStyle={styles.content}>
        <View style={styles.brand} accessibilityRole="header" accessibilityLabel="Mireva">
          <Image source={require('../../assets/logo-mark.png')} style={styles.logo} resizeMode="contain" accessible={false} />
        </View>

        <View style={styles.textBlock}>
          <AppText variant="h1" align="center" accessibilityRole="header">Welcome back</AppText>
          <AppText variant="small" align="center" style={{ marginTop: spacing.xs }}>Sign in to mark attendance, apply for leave and view payslips.</AppText>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHead}>
            <View style={styles.cardIcon}>
              <Icon name="person-outline" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="bodyStrong">Account login</AppText>
              <AppText variant="caption">Details provided by your HR team</AppText>
            </View>
          </View>
          <View style={styles.divider} />

          {(formError || authNotice) ? (
            <View style={styles.banner} accessibilityLiveRegion="assertive">
              <Icon name="alert-circle-outline" size={20} color={colors.error} />
              <AppText variant="small" color={colors.error} style={{ flex: 1 }}>{formError || authNotice}</AppText>
            </View>
          ) : null}

          <View style={styles.form}>
            <Input
              accessibilityLabel="Email" icon="mail-outline" placeholder="Work email" value={empId}
              onChangeText={setEmpId} error={errors.empId} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email"
              returnKeyType="next" onSubmitEditing={() => pwRef.current?.focus()} blurOnSubmit={false}
            />
            <Input
              ref={pwRef} accessibilityLabel="Password" icon="lock-closed-outline" placeholder="Password" value={password}
              onChangeText={setPassword} autoCapitalize="none" autoCorrect={false} error={errors.password} secureTextEntry returnKeyType="done" onSubmitEditing={submit}
            />
            <Button title="Sign In" onPress={submit} loading={loading} style={{ marginTop: spacing.xs }} />
          </View>
        </View>

        <Button title="Forgot Password?" variant="ghost" onPress={() => setFormError('Please contact your HR administrator to reset your password.')} style={styles.forgot} />

        <View style={{ flex: 1 }} />
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background, overflow: 'hidden' },
  watermark: { position: 'absolute', width: 300, height: 410, right: -110, bottom: -70, opacity: 0.05 },
  content: { flexGrow: 1, paddingTop: spacing.xxxl, paddingBottom: spacing.xl },
  brand: { alignItems: 'center' },
  logo: { width: 64, height: 107 },
  textBlock: { marginTop: spacing.xxl, paddingHorizontal: spacing.lg },
  card: {
    backgroundColor: colors.card, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.xl, marginTop: spacing.xxl,
    shadowColor: colors.primary, shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 2,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  cardIcon: { width: 40, height: 40, borderRadius: radius.pill, backgroundColor: colors.infoSoft, alignItems: 'center', justifyContent: 'center' },
  divider: { height: 1, backgroundColor: colors.border, marginTop: spacing.lg },
  form: { marginTop: spacing.lg, gap: spacing.lg },
  forgot: { minHeight: 40, marginTop: spacing.md },
  banner: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', backgroundColor: colors.errorSoft, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.lg },
});
