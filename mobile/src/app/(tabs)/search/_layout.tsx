import { Stack } from 'expo-router';
import { Platform } from 'react-native';
import { useI18n } from '@/lib/i18n';
import { useTheme } from '@/theme/useTheme';

/** On iPhone search keeps the system header, because the system search field lives in it. */
export default function SearchLayout() {
  const { c } = useTheme();
  const { t } = useI18n();
  return (
    <Stack screenOptions={{ headerShown: Platform.OS === 'ios', contentStyle: { backgroundColor: c.bg }, headerTintColor: c.fg, headerShadowVisible: false }}>
      <Stack.Screen name="index" options={{ title: t('tab.search') }} />
    </Stack>
  );
}
