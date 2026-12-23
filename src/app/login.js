import { useEffect, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, Icon, Input, LoginIllustration } from '../components';
import { colors, layout, radius, spacing } from '../theme';
import { useApp } from '../context/AppContext';
import { normalizeMobile } from '../utils/phone';

const SHEET_OVERLAP = 32;

// The server's own wording for these mentions email login, which this app does not have.
const LOGIN_ERRORS = {
  401: 'This mobile number is not registered. Please contact HR.',
  409: 'This mobile number is saved for more than one employee. Please contact HR.',
};

// 2. Employee login (POST /api/auth/login-phone with the mobile number HR saved for the employee)
export default function Login() {
  const { login, authNotice, setAuthNotice } = useApp();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  // The artwork makes way for the keyboard so the field and button stay reachable.
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  const submit = () => {
    if (loading) return;
    const mobile = normalizeMobile(phone);
    setPhoneError(mobile ? null : 'Enter a valid 10-digit mobile number');
    setFormError(null);
    setAuthNotice(null);
    if (!mobile) return;
    setLoading(true);
    login(mobile)
      .then(() => router.replace('/(tabs)'))
      .catch((err) => setFormError(LOGIN_ERRORS[err.status] || err.message))
      .finally(() => setLoading(false));
  };

  const artHeight = Math.max(170, Math.min(height * 0.36, 340));

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.circle, styles.circleRight]} />
      <View style={[styles.circle, styles.circleLeft]} />
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
          overScrollMode="never"
        >
          <View style={[styles.hero, { paddingTop: insets.top + spacing.lg }]}>
            {keyboardOpen ? null : (
              <View style={{ height: artHeight, width: '100%' }}>
                <LoginIllustration />
              </View>
            )}
          </View>

          <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.xl }]}>
            <View style={styles.inner}>
              <View style={styles.accent} />
              <AppText variant="h1" accessibilityRole="header">Sign In</AppText>
              <AppText variant="small" style={styles.subtitle}>Login to continue</AppText>

              {(formError || authNotice) ? (
                <View style={styles.banner} accessibilityLiveRegion="assertive">
                  <Icon name="alert-circle-outline" size={20} color={colors.error} />
                  <AppText variant="small" color={colors.error} style={styles.flex}>{formError || authNotice}</AppText>
                </View>
              ) : null}

              <Input
                label="Mobile Number" placeholder="9878******" value={phone} onChangeText={setPhone}
                error={phoneError} style={styles.form} fieldStyle={styles.field} keyboardType="phone-pad"
                autoComplete="tel" textContentType="telephoneNumber" returnKeyType="done" onSubmitEditing={submit}
              />
              <Button title="Submit" iconRight="arrow-forward-outline" onPress={submit} loading={loading} disabled={!phone.trim()} style={styles.submit} />

              <AppText variant="small" align="center" style={styles.legal}>
                By logging in, you agree to our{' '}
                <AppText variant="smallStrong" color={colors.secondary} accessibilityRole="link" onPress={() => router.push('/privacy')}>
                  Privacy Policy
                </AppText>
              </AppText>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.infoSoft, overflow: 'hidden' },
  flex: { flex: 1 },
  circle: { position: 'absolute', borderRadius: radius.pill, backgroundColor: colors.border },
  circleRight: { width: 260, height: 260, top: 16, right: -110 },
  circleLeft: { width: 180, height: 180, top: 146, left: -110 },
  scroll: { flexGrow: 1 },
  hero: { alignItems: 'center', paddingHorizontal: spacing.xl, paddingBottom: SHEET_OVERLAP + spacing.lg },
  sheet: {
    flexGrow: 1, marginTop: -SHEET_OVERLAP, backgroundColor: colors.card, paddingTop: spacing.xxl, paddingHorizontal: spacing.xxl,
    borderTopLeftRadius: 40, borderTopRightRadius: 40,
  },
  inner: { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' },
  accent: { width: 40, height: 5, borderRadius: radius.pill, backgroundColor: colors.secondary, marginBottom: spacing.lg },
  subtitle: { marginTop: spacing.xs },
  banner: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', backgroundColor: colors.errorSoft, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.lg },
  form: { marginTop: spacing.xl },
  field: { minHeight: 56, borderRadius: radius.lg, backgroundColor: colors.background },
  submit: { minHeight: 56, borderRadius: radius.lg, marginTop: spacing.xxl },
  legal: { marginTop: spacing.lg },
});
