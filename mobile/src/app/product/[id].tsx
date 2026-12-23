import * as WebBrowser from 'expo-web-browser';
import { useLocalSearchParams } from 'expo-router';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DealPill } from '@/features/product/DealPill';
import { PriceChart } from '@/features/product/PriceChart';
import { OldPrice } from '@/features/product/Product';
import { WatchButton } from '@/features/product/WatchButton';
import { eur, unitLabel } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { useAddToList, useProduct } from '@/lib/queries';
import type { Listing, Product } from '@/lib/types';
import { useTheme } from '@/theme/useTheme';
import { Button } from '@/ui/Button';
import { ChainTile, StoreLine, useChainName } from '@/ui/Chain';
import { Empty } from '@/ui/Empty';
import { Enter } from '@/ui/Enter';
import { Price } from '@/ui/Price';
import { ProductImage } from '@/ui/ProductImage';
import { Group, Head, Row } from '@/ui/Rows';
import { RowsSkeleton, Skeleton } from '@/ui/Skeleton';
import { Txt } from '@/ui/Text';
import { toast } from '@/ui/Toast';

/** A sheet over the current screen: half height first, full height when pulled up. */
export default function ProductSheet() {
  const { c } = useTheme();
  const { t } = useI18n();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const { data, isError, refetch } = useProduct(Number.isInteger(id) ? id : null);
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      nestedScrollEnabled
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 30, paddingBottom: bottom + 32 }}
      showsVerticalScrollIndicator={false}
    >
      {Platform.OS !== 'ios' && <View style={[styles.grabber, { backgroundColor: c.lineStrong }]} />}
      {data ? <Details product={data} />
        : isError ? <Empty icon="warning" title={t('common.error')} action={{ label: t('common.retry'), onPress: refetch }} />
        : <Loading />}
    </ScrollView>
  );
}

function Details({ product: p }: { product: Product }) {
  const { c } = useTheme();
  const { t, lang } = useI18n();
  const name = useChainName();
  const addToList = useAddToList();
  const listings = [...p.listings].sort((a, b) => Number(a.stale) - Number(b.stale) || a.price - b.price);
  const fresh = listings.filter((l) => !l.stale);
  const best = fresh[0] ?? listings[0];
  const spread = fresh.length > 1 ? fresh[fresh.length - 1].price - best.price : 0;

  const priceOf = (l: Listing, i: number) => {
    const unit = l.unit_price != null ? `${eur(l.unit_price, l.unit_price < 0.1 ? 3 : 2)}/${unitLabel(l.unit, lang)}` : null;
    const cheapest = l === best && fresh.length > 1;
    return (
      <Row
        key={l.id}
        first={!i}
        inset={66}
        style={l.stale && { opacity: 0.55 }}
        label={`${name(l.chain)}, ${eur(l.price)}`}
        onPress={l.url ? () => { WebBrowser.openBrowserAsync(l.url!); } : undefined}
        left={<ChainTile chain={l.chain} size={40} />}
        title={name(l.chain)}
        sub={
          <View style={styles.notes}>
            {cheapest && <Txt variant="caption" weight="600" color={c.accent}>{t('product.cheapest')}</Txt>}
            {unit && <Txt variant="caption">{unit}</Txt>}
            {l.stale && <Txt variant="caption">{t('product.stale')}</Txt>}
          </View>
        }
        right={
          <>
            <View style={styles.pill}><DealPill deal={l} /></View>
            <View style={{ alignItems: 'flex-end' }}>
              <Price value={l.price} size="ml" sale={l === best} />
              <OldPrice value={l.old_price} />
            </View>
          </>
        }
      />
    );
  };

  return (
    <>
      <View style={styles.hero}>
        <ProductImage src={p.image} size={128} radius={22} />
        <View style={{ flex: 1, gap: 3 }}>
          <Txt variant="section" accessibilityRole="header" numberOfLines={4}>{p.name}</Txt>
          {p.size && <Txt variant="sub">{p.size}</Txt>}
          {best && <Price value={best.price} size="xl" sale style={{ marginTop: 2 }} />}
          {best && <StoreLine chain={best.chain} size={20} />}
        </View>
      </View>
      {spread >= 0.05 && (
        <Txt weight="600" color={c.accent} style={styles.save}>{t('product.saveUpTo', { v: eur(spread) })}</Txt>
      )}
      <View style={styles.two}>
        <WatchButton product={p} />
        <Button
          style={{ flex: 1 }}
          icon="plus"
          label={t('product.addList')}
          onPress={() => {
            addToList.mutate({ product: p });
            toast(t('product.added'));
          }}
        />
      </View>
      {listings.length > 0 && (
        <Enter>
          <Head>{t('product.prices')}</Head>
          <Group>{listings.map(priceOf)}</Group>
        </Enter>
      )}
      <Enter i={2}>
        <Head>{t('product.history')}</Head>
        <PriceChart history={p.history ?? {}} />
      </Enter>
    </>
  );
}

const Loading = () => (
  <View style={{ gap: 18 }}>
    <View style={styles.hero}>
      <Skeleton width={128} height={128} radius={22} />
      <View style={{ flex: 1, gap: 10 }}><Skeleton height={20} /><Skeleton width="60%" height={16} /><Skeleton width="70%" height={38} /></View>
    </View>
    <View style={styles.two}><Skeleton height={50} radius={25} style={{ flex: 1 }} /><Skeleton height={50} radius={25} style={{ flex: 1 }} /></View>
    <RowsSkeleton />
  </View>
);

const styles = StyleSheet.create({
  grabber: { position: 'absolute', top: -20, alignSelf: 'center', width: 38, height: 5, borderRadius: 3 },
  hero: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  save: { fontSize: 15, marginTop: 14, marginHorizontal: 2 },
  two: { flexDirection: 'row', gap: 10, marginTop: 14 },
  notes: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 8 },
  pill: { maxWidth: 104 },
});
