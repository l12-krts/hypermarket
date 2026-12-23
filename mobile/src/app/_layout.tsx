import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { persistOptions, queryClient, watchPhone } from '@/lib/cache';
import { PrefsProvider } from '@/lib/prefs';
import { restoreSession, useSession } from '@/lib/session';
import { useAlertTaps } from '@/lib/useAlertTaps';
import { useTheme } from '@/theme/useTheme';
import { ToastHost } from '@/ui/Toast';
import { canZoom } from '@/ui/Zoom';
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

/** Pages that grow out of a button. Where the phone can't do it, ui/Zoom draws it over the tabs. */
const grown = canZoom ? {} : { presentation: 'transparentModal' as const, animation: 'none' as const, contentStyle: { backgroundColor: 'transparent' } };
/** Half height first, then the whole screen. */
const sheet = {
  presentation: 'formSheet' as const, sheetAllowedDetents: [0.66, 1], sheetGrabberVisible: true, sheetCornerRadius: 36,
};
const camera = { presentation: 'fullScreenModal' as const, animation: 'fade' as const };

function Screens() {
  const { c, dark } = useTheme();
  const { status } = useSession();
  useAlertTaps(status === 'in');
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.bg);
  }, [c.bg]);
  useEffect(() => {
    if (status !== 'loading') SplashScreen.hideAsync();
  }, [status]);
  if (status === 'loading') return null;

  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Protected guard={status === 'in'} redirectTo="sign-in">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="wallet" options={grown} />
          <Stack.Screen name="notifications" options={grown} />
          <Stack.Screen name="flyer/[id]" options={grown} />
          <Stack.Screen name="settings" options={{ animation: 'ios_from_right' }} />
          <Stack.Screen name="product/[id]" options={sheet} />
          <Stack.Screen name="scan" options={camera} />
          <Stack.Screen name="add-card" options={camera} />
        </Stack.Protected>
        <Stack.Protected guard={status === 'out'} redirectTo="(tabs)">
          <Stack.Screen name="sign-in" options={{ animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Screen name="auth" options={{ animation: 'none' }} />
      </Stack>
    </>
  );
}
