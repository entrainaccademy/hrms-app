import { useEffect } from 'react';
import { Stack, router, usePathname } from 'expo-router';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppLock, BottomToast, TopToast } from '../components';
import { AppProvider, useApp } from '../context/AppContext';
import { colors } from '../theme';

// Screens that work without a session. Privacy is linked from the login screen.
const PUBLIC_PATHS = ['/', '/login', '/privacy'];

// Any other screen requires a signed-in user (covers session expiry on every route).
function AuthGuard() {
  const { user, booting } = useApp();
  const pathname = usePathname();
  useEffect(() => {
    if (!booting && !user && !PUBLIC_PATHS.includes(pathname)) router.replace('/login');
  }, [booting, user, pathname]);
  return null;
}

// Realtime popup from HR (approved / rejected / attendance updated): sits above every screen, auto-hides after 3 s.
function LiveToast() {
  const { liveToast, dismissLiveToast } = useApp();
  const insets = useSafeAreaInsets();
  return <TopToast toast={liveToast} onDone={dismissLiveToast} offsetTop={insets.top} />;
}

function Snack() {
  const { snack, dismissSnack } = useApp();
  const insets = useSafeAreaInsets();
  return <BottomToast toast={snack} onDone={dismissSnack} offsetBottom={insets.bottom} />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <AuthGuard />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: 'slide_from_right' }}>
          <Stack.Screen name="index" options={{ animation: 'fade' }} />
          <Stack.Screen name="login" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="(tabs)" options={{ animation: 'fade', gestureEnabled: false }} />
        </Stack>
        <LiveToast />
        <Snack />
        <AppLock />
      </AppProvider>
    </SafeAreaProvider>
  );
}
