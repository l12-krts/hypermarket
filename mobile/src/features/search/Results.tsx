import { useEffect } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useI18n } from '@/lib/i18n';
import { useSearch } from '@/lib/queries';
import { useRecent } from '@/lib/recent';
import { setQuery, useQueryText } from '@/lib/searchQuery';
import { useDebounced } from '@/lib/useDebounced';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { Chip } from '@/ui/Chip';
import { Empty } from '@/ui/Empty';
import { Enter } from '@/ui/Enter';
import { Icon } from '@/ui/Icon';
import { Group, Head, Row } from '@/ui/Rows';
import type { Row as ScreenRow } from '@/ui/Screen';
import { RowsSkeleton } from '@/ui/Skeleton';
import { Txt } from '@/ui/Text';
import { ProductRow } from '../product/Product';

const TRY = ['ελαιόλαδο', 'χαρτί υγείας', 'αυγά', 'μακαρόνια', 'γιαούρτι', 'καφές'];

/** What the search screen shows for the text in the search field. */
export function useResults(): { head: React.ReactNode; rows: ScreenRow[] } {
  const { c } = useTheme();
  const { t } = useI18n();
  const text = useQueryText().trim();
  const q = useDebounced(text, 350);
  const { recent, add, clear } = useRecent();
  const { data, isError, isPlaceholderData, refetch } = useSearch(q);
  const pick = (v: string) => {
    Keyboard.dismiss();
    setQuery(v);
  };
  const results = data?.results ?? [];
  const settled = q === text && !isPlaceholderData;
  const running = !settled || data?.status === 'running';

  // Remember what gave results once the typing has stopped for a while.
  useEffect(() => {
    if (!settled || !results.length) return;
    const timer = setTimeout(() => add(q), 1500);
    return () => clearTimeout(timer);
  }, [settled, results.length, q, add]);

  if (text.length < 2) {
    return {
      rows: [],
      head: (
        <Enter>
          {recent.length > 0 && (
            <>
              <Head first action={t('search.clear')} onAction={clear}>{t('home.recent')}</Head>
              <Group>
                {recent.map((r, i) => (
                  <Row key={r} first={!i} inset={50} title={r} style={{ minHeight: 52 }} left={<Icon name="clock" size={22} color={c.muted} />} onPress={() => pick(r)} />
                ))}
              </Group>
            </>
          )}
          <Head first={!recent.length}>{t('home.suggest')}</Head>
          <View style={styles.chips}>{TRY.map((s) => <Chip key={s} label={s} onPress={() => pick(s)} />)}</View>
        </Enter>
      ),
    };
  }
  if (isError && !data) {
    return { rows: [], head: <Empty icon="offline" title={t('common.error')} action={{ label: t('common.retry'), onPress: refetch }} /> };
  }
  return {
    rows: results.map((p, i) => ({
      key: String(p.id),
      render: () => (
        <View style={[{ backgroundColor: c.card, overflow: 'hidden' }, !i && styles.top, i === results.length - 1 && styles.bottom]}>
          <ProductRow product={p} first={!i} />
        </View>
      ),
    })),
    head: (
      <>
        <View style={{ height: 4 }} />
        {running && <Live />}
        {results.length > 0 && (
          <Txt variant="sub" accessibilityLiveRegion="polite" style={styles.count}>
            {running ? t('search.searching') : `${results.length} ${t(results.length === 1 ? 'search.result' : 'search.results')}`}
          </Txt>
        )}
        {!results.length && (running ? <RowsSkeleton count={5} /> : <Empty icon="search" title={t('search.none')} hint={t('search.noneHint')} />)}
      </>
    ),
  };
}

/** A thin bar that runs while the shops are being searched. */
function Live() {
  const { c } = useTheme();
  const k = useSharedValue(0);
  useEffect(() => { k.value = withRepeat(withTiming(1, { duration: 1000, easing: Easing.linear }), -1); }, [k]);
  const run = useAnimatedStyle(() => ({ left: `${-40 + k.value * 140}%` }));
  return <View style={[styles.live, { backgroundColor: c.line }]}><Animated.View style={[styles.runner, { backgroundColor: c.accentFill }, run]} /></View>;
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  count: { marginHorizontal: 4, marginBottom: 10 },
  live: { height: 3, borderRadius: 2, overflow: 'hidden', marginHorizontal: 4, marginBottom: 12 },
  runner: { position: 'absolute', width: '40%', height: 3, borderRadius: 2 },
  top: { borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card },
  bottom: { borderBottomLeftRadius: radius.card, borderBottomRightRadius: radius.card },
});
