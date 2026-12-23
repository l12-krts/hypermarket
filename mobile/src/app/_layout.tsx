import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { persistOptions, queryClient, watchPhone } from '@/lib/cache';
import { PrefsProvider } from '@/lib/prefs';
import { restoreSession, useSession } from '@/lib/session';
import { useTheme } from '@/theme/useTheme';
import { ToastHost } from '@/ui/Toast';
import '@/web-preview.css';

SplashScreen.preventAutoHideAsync();
watchPhone();
restoreSession();

export default function RootLayout() {
  const [fonts, fontError] = useFonts({ 'Allo-Bold': require('@assets/fonts/Allo-Bold.otf') });
  if (!fonts && !fontError) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
        <PrefsProvider>
          <Screens />
          <ToastHost />
        </PrefsProvider>
      </PersistQueryClientProvider>
    </GestureHandlerRootView>
  );
}

const canZoom = Platform.OS === 'ios' && Number.parseInt(String(Platform.Version), 10) >= 18;

function Screens() {
  const { c, dark } = useTheme();
  const { status } = useSession();
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.bg);
  }, [c.bg]);
  useEffect(() => {
    if (status !== 'loading') SplashScreen.hideAsync();
  }, [status]);
  if (status === 'loading') return null;

  const full = canZoom ? {} : { animation: 'fade' as const };
  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Protected guard={status === 'in'} redirectTo="sign-in">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="wallet" options={full} />
          <Stack.Screen name="notifications" options={full} />
          <Stack.Screen name="settings" />
        </Stack.Protected>
        <Stack.Protected guard={status === 'out'} redirectTo="(tabs)">
          <Stack.Screen name="sign-in" options={{ animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Screen name="auth" options={{ animation: 'none' }} />
      </Stack>
    </>
  );
}
