import { Stack } from 'expo-router';
import { ScrollView } from 'react-native';
import { useI18n } from '@/lib/i18n';

export default function Search() {
  const { t } = useI18n();
  return (
    <>
      <Stack.SearchBar placeholder={t('home.search')} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" />
    </>
  );
}
