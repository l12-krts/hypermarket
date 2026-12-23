import { Stack, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { FlatList } from 'react-native';
import type { SearchBarCommands } from 'react-native-screens';
import { useResults } from '@/features/search/Results';
import { useI18n } from '@/lib/i18n';
import { getQuery, setQuery, useQueryText } from '@/lib/searchQuery';
import { GlassButton } from '@/ui/Glass';

export default function Search() {
  const { t } = useI18n();
  const router = useRouter();
  const { head, rows } = useResults();
  const text = useQueryText();
  const typed = useRef(getQuery());
  const bar = useRef<SearchBarCommands>(null);
  // A recent search or a scanned product fills the field too.
  useEffect(() => {
    if (text !== typed.current) bar.current?.setText(text);
    typed.current = text;
  }, [text]);
  return (
    <>
      <Stack.SearchBar
        ref={bar}
        placeholder={t('home.search')}
        onChangeText={(e) => {
          typed.current = e.nativeEvent.text;
          setQuery(e.nativeEvent.text);
        }}
        onCancelButtonPress={() => setQuery('')}
      />
      <Stack.Screen options={{ headerRight: () => <GlassButton icon="scan" size={44} label={t('home.scan')} onPress={() => router.push('/scan')} /> }} />
      <FlatList
        data={rows}
        keyExtractor={(r) => r.key}
        renderItem={({ item }) => item.render()}
        ListHeaderComponent={<>{head}</>}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
      />
    </>
  );
}
