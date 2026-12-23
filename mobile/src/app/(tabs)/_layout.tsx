import { NativeTabs } from 'expo-router/native-tabs';
import { Platform } from 'react-native';
import { useI18n } from '@/lib/i18n';
import { useLists } from '@/lib/queries';
import { useTheme } from '@/theme/useTheme';

export default function Tabs() {
  const { c } = useTheme();
  const { t } = useI18n();
  const open = useLists().data?.[0]?.items.filter((i) => !i.checked).length ?? 0;
  // iOS draws its own glass; elsewhere the bar takes the app's surface colour.
  const surface = Platform.OS === 'ios' ? {} : {
    backgroundColor: c.card, indicatorColor: c.accentSoft, iconColor: { default: c.muted, selected: c.accent },
    labelStyle: { default: { color: c.muted }, selected: { color: c.accent } },
  };
  return (
    <NativeTabs minimizeBehavior="onScrollDown" tintColor={c.accent} {...surface}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{t('tab.home')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="deals">
        <NativeTabs.Trigger.Label>{t('tab.deals')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'tag', selected: 'tag.fill' }} md="sell" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="list">
        <NativeTabs.Trigger.Label>{t('tab.list')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="checklist" md="checklist" />
        {/* `hidden` only works without a number. */}
        <NativeTabs.Trigger.Badge hidden={!open}>{open ? String(open) : undefined}</NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="search" role="search">
        <NativeTabs.Trigger.Label>{t('tab.search')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="magnifyingglass" md="search" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
