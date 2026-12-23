import { ScrollView, View } from 'react-native';
import { useI18n } from '@/lib/i18n';
import { TopBar, useScreenScroll } from '@/ui/TopBar';

export default function List() {
  const { t } = useI18n();
  return (
    <View style={{ flex: 1 }}>
      <ScrollView {...useScreenScroll()} />
      <TopBar title={t('list.title')} />
    </View>
  );
}
