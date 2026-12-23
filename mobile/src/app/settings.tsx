import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Linking, Platform, View } from 'react-native';
import { alertsOn, disableAlerts, enableAlerts } from '@/lib/alerts';
import { api, isWeb } from '@/lib/api';
import { timeAgo, type Lang } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { usePrefs } from '@/lib/prefs';
import { useMe, useStatus } from '@/lib/queries';
import { useSession } from '@/lib/session';
import { useTheme } from '@/theme/useTheme';
import { Button } from '@/ui/Button';
import { Group, Head, Row } from '@/ui/Rows';
import { Screen } from '@/ui/Screen';
import { Segmented } from '@/ui/Segmented';
import { Txt } from '@/ui/Text';
import { Toggle } from '@/ui/Toggle';

export default function Settings() {
  const { t, lang } = useI18n();
  const { c } = useTheme();
  const { theme, setLang, setTheme } = usePrefs();
  const router = useRouter();
  const { signOut } = useSession();
  const me = useMe().data;
  const status = useStatus().data;
  const [alerts, setAlerts] = useState(false);
  useEffect(() => { alertsOn().then(setAlerts); }, []);

  const chooseLang = (next: Lang) => {
    setLang(next);
    api.post('/auth/me/lang', { lang: next }).catch(() => {}); // the server only uses it for the texts of alerts
  };
  const switchAlerts = async (on: boolean) => {
    setAlerts(on);
    if (!on) return disableAlerts();
    if (await enableAlerts().catch(() => 'denied') === 'on') return;
    setAlerts(false);
    if (!isWeb) Alert.alert(t('settings.alertsDenied'), undefined, [{ text: t('common.cancel'), style: 'cancel' }, { text: t('settings.title'), onPress: () => { Linking.openSettings(); } }]);
  };
  const leave = () => {
    if (isWeb) return signOut();
    Alert.alert(t('settings.logoutAsk'), undefined, [{ text: t('common.cancel'), style: 'cancel' }, { text: t('settings.logout'), style: 'destructive', onPress: () => { signOut(); } }]);
  };

  return (
    <Screen title={t('settings.title')} onClose={() => router.back()} back>
      <Head first>{t('settings.language')}</Head>
      <Segmented value={lang} onChange={chooseLang} options={[{ value: 'el', label: 'Ελληνικά' }, { value: 'en', label: 'English' }]} />
      <Head>{t('settings.appearance')}</Head>
      <Segmented value={theme} onChange={setTheme} options={[
        { value: 'auto', label: t('settings.auto') }, { value: 'light', label: t('settings.light') }, { value: 'dark', label: t('settings.dark') },
      ]} />
      <Head>{t('settings.notifications')}</Head>
      <Group style={{ paddingHorizontal: 14, paddingTop: 4, paddingBottom: 14 }}>
        <Toggle label={t('settings.background')} value={alerts} onChange={switchAlerts} />
        <Txt variant="sub">{t(Platform.OS === 'ios' ? 'settings.backgroundIos' : 'settings.backgroundAndroid')}</Txt>
      </Group>
      <Head>{t('settings.data')}</Head>
      <Group>
        <Row first title={t('settings.schedule', { t: status?.scrape_time ?? '–' })} sub={status?.last_scrape ? `${t('home.updated')} ${timeAgo(status.last_scrape, lang)}` : undefined} />
        {me && <Row inset={14} title={me.name ?? me.email} sub={me.name ? me.email : undefined} />}
      </Group>
      <View style={{ height: 24 }} />
      <Button tone="plain" label={t('settings.logout')} onPress={leave} />
      <Txt variant="caption" color={c.subtle} style={{ textAlign: 'center', marginTop: 20 }}>HyperMarket {Constants.expoConfig?.version}</Txt>
    </Screen>
  );
}
