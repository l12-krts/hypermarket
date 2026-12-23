import { ScrollView } from 'react-native';
import { usePrefs } from '@/lib/prefs';
import { useI18n } from '@/lib/i18n';
import { useTheme } from '@/theme/useTheme';
import { Press } from '@/ui/Pressable';
import { Price } from '@/ui/Price';
import { Txt } from '@/ui/Text';

/** Temporary: shows the basic pieces. Replaced by the tabs. */
export default function Samples() {
  const { c } = useTheme();
  const { t, lang } = useI18n();
  const { setLang } = usePrefs();
  return (
    <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 72, gap: 12 }}>
      <Txt variant="title">{t('tab.home')}</Txt>
      <Txt variant="section">{t('home.topDeals')}</Txt>
      <Txt>{t('login.tagline')}</Txt>
      <Txt variant="sub">{t('home.updated')}</Txt>
      <Txt variant="caption">{t('product.stale')}</Txt>
      <Price value={8.49} size="xl" sale />
      <Price value={1234.5} />
      <Press
        onPress={() => setLang(lang === 'el' ? 'en' : 'el')}
        style={{ backgroundColor: c.accentFill, borderRadius: 22, padding: 16, alignItems: 'center' }}
      >
        <Txt color={c.accentFg} weight="600">{t('product.addList')}</Txt>
      </Press>
    </ScrollView>
  );
}
