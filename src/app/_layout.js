import { useEffect } from 'react';
import { Stack, router, usePathname } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '../context/AppContext';
import { colors } from '../theme';

// Any screen other than splash/login requires a signed-in user (covers session expiry on every route).
function AuthGuard() {
  const { user, booting } = useApp();
  const pathname = usePathname();
  useEffect(() => {
    if (!booting && !user && pathname !== '/' && pathname !== '/login') router.replace('/login');
  }, [booting, user, pathname]);
  return null;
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
          <Stack.Screen name="checkin-success" options={{ gestureEnabled: false, animation: 'fade' }} />
          <Stack.Screen name="checkout-success" options={{ gestureEnabled: false, animation: 'fade' }} />
        </Stack>
      </AppProvider>
    </SafeAreaProvider>
  );
}
