import { Image } from 'expo-image';
import { router } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { BonusRow, ProductTile } from '@/features/product/Product';
import { timeAgo } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { useDeals, useOffers, useStatus } from '@/lib/queries';
import { useTheme } from '@/theme/useTheme';
import { Empty } from '@/ui/Empty';
import { Enter } from '@/ui/Enter';
import { Icon } from '@/ui/Icon';
import { Group, Head, Row } from '@/ui/Rows';
import { Screen } from '@/ui/Screen';
import { RowsSkeleton, Skeleton } from '@/ui/Skeleton';
import { Txt } from '@/ui/Text';

const TILE = 164;

/** `at` makes every tap count, also when that part of Deals was already chosen. */
const seeAll = (part: 'offers' | 'bonus') => router.navigate({ pathname: '/deals', params: { part, at: Date.now() } });

export default function Home() {
  const { t, lang } = useI18n();
  const { c } = useTheme();
  const offers = useOffers(null, null);
  const bonus = useDeals(null, 0);
  const { data: status } = useStatus();
  const top = offers.data?.filter((o) => o.old_price).slice(0, 14);
  const points = bonus.data?.filter((d) => d.active).slice(0, 5);
  const failed = offers.isError && !offers.data;

  const updated = !status ? '' : status.daily_running ? t('home.scraping') : [
    status.last_scrape && `${t('home.updated')} ${timeAgo(status.last_scrape, lang)}`,
    `${t('home.nextScrape')} ${status.scrape_time}`,
  ].filter(Boolean).join('. ');

  return (
    <Screen title={t('tab.home')} refresh={['offers', 'deals', 'status', 'notifications']}>
      <Head first action={t('home.seeAll')} onAction={() => seeAll('offers')}>{t('home.topDeals')}</Head>
      {failed ? <Empty icon="offline" title={t('common.error')} action={{ label: t('common.retry'), onPress: () => { offers.refetch(); bonus.refetch(); } }} />
        : !top ? <View style={styles.loading}>{[0, 1, 2].map((i) => <Skeleton key={i} width={TILE} height={248} radius={22} />)}</View>
        : !top.length ? <Group><Empty icon="deals" title={t('deals.empty')} hint={t('deals.emptyHint', { t: status?.scrape_time ?? '06:00' })} /></Group>
        : (
          <FlatList
            horizontal
            data={top}
            keyExtractor={(o) => String(o.id)}
            renderItem={({ item, index }) => <Enter i={index} style={{ width: TILE }}><ProductTile offer={item} style={{ flex: 1 }} /></Enter>}
            showsHorizontalScrollIndicator={false}
            snapToInterval={TILE + 12}
            decelerationRate="fast"
            style={styles.rail}
            contentContainerStyle={styles.railRow}
          />
        )}

      {!failed && (!points || points.length > 0) && (
        <>
          <Head action={t('home.seeAllPoints')} onAction={() => seeAll('bonus')}>{t('home.bonus')}</Head>
          {!points ? <RowsSkeleton /> : (
            <Enter i={3}><Group>{points.map((d, i) => <BonusRow key={d.id} deal={d} first={!i} />)}</Group></Enter>
          )}
        </>
      )}

      <Txt variant="caption" style={styles.foot}>{updated}</Txt>
      <Group>
        <Row
          first
          onPress={() => router.push('/settings')}
          left={<Image source={require('@assets/icon.png')} style={styles.icon} accessible={false} />}
          title={t('settings.title')}
          sub={t('settings.about')}
          right={<Icon name="next" size={18} color={c.subtle} weight="semibold" />}
        />
      </Group>
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { flexDirection: 'row', gap: 12, marginRight: -200 },
  rail: { marginHorizontal: -16, flexGrow: 0 },
  railRow: { gap: 12, paddingHorizontal: 16 },
  foot: { textAlign: 'center', marginTop: 22, marginBottom: 14, marginHorizontal: 12 },
  icon: { width: 44, height: 44, borderRadius: 11 },
});
