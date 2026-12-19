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
    <Screen edges={['top', 'bottom']} contentStyle={styles.content}>
      <View style={styles.brand} accessibilityRole="header" accessibilityLabel="Mireva Staff">
        <Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode='contain' accessible={false} />
        <AppText style={styles.sub}>STAFF</AppText>
      </View>

      <AppText variant="h2" accessibilityRole="header" style={{ marginTop: spacing.xxxl }}>Login</AppText>
      <AppText variant="small" style={{ marginTop: spacing.xs }}>Sign in to your staff account</AppText>

      {(formError || authNotice) ? (
        <View style={styles.banner} accessibilityLiveRegion="assertive">
          <Icon name="alert-circle-outline" size={20} color={colors.error} />
          <AppText variant="small" color={colors.error} style={{ flex: 1 }}>{formError || authNotice}</AppText>
        </View>
      ) : null}

      <View style={styles.form}>
        <Input
          accessibilityLabel="Email" icon="mail-outline" placeholder="Email" value={empId}
          onChangeText={setEmpId} error={errors.empId} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email"
          returnKeyType="next" onSubmitEditing={() => pwRef.current?.focus()} blurOnSubmit={false}
        />
        <Input
          ref={pwRef} accessibilityLabel="Password" icon="lock-closed-outline" placeholder="Password" value={password}
          onChangeText={setPassword} autoCapitalize="none" autoCorrect={false} error={errors.password} secureTextEntry returnKeyType="done" onSubmitEditing={submit}
        />
        <Button title="Sign In" onPress={submit} loading={loading} style={{ marginTop: spacing.sm }} />
        <Button title="Forgot Password?" variant="ghost" onPress={() => setFormError('Please contact your HR administrator to reset your password.')} style={styles.forgot} />
      </View>

      <View style={{ flex: 1 }} />
      <AppText variant="caption" align="center" style={{ marginTop: spacing.xxl }}>v1.0.0</AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingTop: spacing.xxxl, paddingBottom: spacing.xl },
  brand: { alignItems: 'center', marginTop: spacing.xl },
  logo: { width: 96, height: 131 },
  sub: { fontSize: 12, lineHeight: 18, fontWeight: '400', letterSpacing: 5, color: colors.secondary, paddingLeft: 5, marginTop: spacing.sm },
  form: { marginTop: spacing.xxl, gap: spacing.lg },
  forgot: { minHeight: 40 },
  banner: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', backgroundColor: colors.errorSoft, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.lg },
});
