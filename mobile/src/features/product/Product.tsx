import { router } from 'expo-router';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { eur, pctOff } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import type { BonusDeal, OfferItem, Product } from '@/lib/types';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { ChainTile, StoreLine, useChainName } from '@/ui/Chain';
import { Press } from '@/ui/Pressable';
import { Price } from '@/ui/Price';
import { ProductImage } from '@/ui/ProductImage';
import { Row } from '@/ui/Rows';
import { Txt } from '@/ui/Text';
import { DealPill, PointsPill } from './DealPill';

export const openProduct = (id: number) => router.push(`/product/${id}`);

export function OldPrice({ value }: { value: number | null }) {
  if (!value) return null;
  return <Txt variant="caption" maxFontSizeMultiplier={1.3} style={{ textDecorationLine: 'line-through' }}>{eur(value)}</Txt>;
}

/** An offer in the rail on Home and in the grid of Deals. */
export function ProductTile({ offer: o, style }: { offer: OfferItem; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const name = useChainName();
  const off = pctOff(o.price, o.old_price);
  return (
    <Press
      onPress={() => openProduct(o.product.id)}
      accessibilityLabel={`${o.product.name}, ${eur(o.price)}, ${name(o.chain)}${off ? `, -${off}%` : ''}`}
      style={[styles.tile, { backgroundColor: c.card }, style]}
    >
      <ProductImage src={o.product.image} size="100%" ratio={1.12} />
      <View style={styles.pill}><DealPill deal={o} /></View>
      <Txt numberOfLines={2} weight="500" style={styles.name}>{o.product.name}</Txt>
      <View style={styles.prices}>
        <Price value={o.price} size="lg" sale />
        <OldPrice value={o.old_price} />
      </View>
      <StoreLine chain={o.chain} />
    </Press>
  );
}

/** A search result. */
export function ProductRow({ product: p, first }: { product: Product; first?: boolean }) {
  const { t } = useI18n();
  const best = p.listings.filter((l) => !l.stale).sort((a, b) => a.price - b.price)[0] ?? p.listings[0];
  const stores = p.chains === 1 ? t('search.inStore') : t('search.inStores', { n: p.chains });
  return (
    <Row
      first={first}
      inset={86}
      onPress={() => openProduct(p.id)}
      left={<ProductImage src={p.image} size={60} />}
      title={p.name}
      sub={[p.size, stores].filter(Boolean).join(', ')}
      right={
        <View style={styles.right}>
          <Price value={p.best_price} size="ml" sale={!!best?.old_price} />
          <OldPrice value={best?.old_price ?? null} />
        </View>
      }
    />
  );
}

/** A points deal. */
export function BonusRow({ deal: d, first }: { deal: BonusDeal; first?: boolean }) {
  return (
    <Row
      first={first}
      onPress={d.product_id ? () => openProduct(d.product_id!) : undefined}
      left={<ProductImage src={d.image} size={44} />}
      title={d.title}
      sub={<PointsPill deal={d} />}
      right={<ChainTile chain={d.chain} size={28} />}
    />
  );
}

const styles = StyleSheet.create({
  tile: { borderRadius: radius.card, borderCurve: 'continuous', padding: 12 },
  pill: { position: 'absolute', top: 18, left: 18, right: 18 },
  name: { marginTop: 10, fontSize: 15, lineHeight: 19, minHeight: 38 },
  prices: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 7, marginTop: 5, marginBottom: 4 },
  right: { alignItems: 'flex-end' },
});
