import { Stack } from 'expo-router';
import { useI18n } from '@/lib/i18n';
import { useTheme } from '@/theme/useTheme';

/** Search keeps the system header, because the system search field lives in it. */
export default function SearchLayout() {
  const { c } = useTheme();
  const { t } = useI18n();
  return (
    <Stack screenOptions={{ contentStyle: { backgroundColor: c.bg }, headerTintColor: c.fg, headerShadowVisible: false }}>
      <Stack.Screen name="index" options={{ title: t('tab.search') }} />
    </Stack>
  );
}
