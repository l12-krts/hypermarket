import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withSpring } from 'react-native-reanimated';
import { eur } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { spring } from '@/theme/motion';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { ChainTile, useChainName } from '@/ui/Chain';
import { Expand } from '@/ui/Expand';
import { Icon } from '@/ui/Icon';
import { Press } from '@/ui/Pressable';
import { Price } from '@/ui/Price';
import { Txt } from '@/ui/Text';
import type { Basket } from './optimizer';

/** Where the whole list is cheapest. Opens to compare the other shops. */
export function OptimizerCard({ basket: b }: { basket: Basket }) {
  const { c } = useTheme();
  const { t } = useI18n();
  const name = useChainName();
  const [open, setOpen] = useState(false);
  const turn = useDerivedValue(() => withSpring(open ? 180 : 0, spring(0.36)));
  const chevron = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));
  const notes = [
    b.best.missing ? t('list.missing', { n: b.best.missing }) : t('product.cheapest'),
    b.saves ? t('list.save', { v: eur(b.saves) }) : '',
  ].filter(Boolean).join(', ');

  const line = (key: string, left: ReactNode, text: string, total: number, extra?: { missing?: number; good?: boolean; quiet?: boolean }) => (
    <View key={key} style={[styles.line, { borderTopColor: c.line }]}>
      <View style={styles.marks}>{left}</View>
      <Txt numberOfLines={2} color={extra?.quiet ? c.muted : undefined} style={styles.name}>{text}</Txt>
      {!!extra?.missing && <Txt variant="caption">{t('list.missing', { n: extra.missing })}</Txt>}
      <Price value={total} size="sm" sale={extra?.good} />
    </View>
  );

  return (
    <View style={[styles.card, { backgroundColor: c.accentSoft }]}>
      <Press to={0.98} accessibilityState={{ expanded: open }} accessibilityHint={t('list.compare')} onPress={() => setOpen(!open)} style={styles.top}>
        <ChainTile chain={b.best.chain} size={46} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt weight="700" numberOfLines={1} style={styles.best}>{name(b.best.chain)}</Txt>
          <Txt variant="sub" numberOfLines={2}>{notes}</Txt>
        </View>
        <Price value={b.best.total} size="top" sale />
        <Animated.View style={chevron}><Icon name="down" size={18} color={c.muted} weight="semibold" /></Animated.View>
      </Press>
      <Expand open={open}>
        {b.others.map((s) => line(s.chain, <ChainTile chain={s.chain} size={26} />, name(s.chain), s.total, { missing: s.missing }))}
        {b.pair && line('pair', b.pair.chains.map((k) => <ChainTile key={k} chain={k} size={26} />), t('list.twoStores'), b.pair.total, { missing: b.pair.missing, good: true })}
        {line('lowest', null, t('list.anywhere'), b.lowest, { quiet: true })}
        {b.unlinked > 0 && <Txt variant="caption" style={styles.unlinked}>{t('list.unlinked', { n: b.unlinked })}</Txt>}
      </Expand>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, borderCurve: 'continuous', overflow: 'hidden', marginBottom: 14 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15 },
  best: { fontSize: 18, lineHeight: 22 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingHorizontal: 15, paddingVertical: 6, borderTopWidth: 1 },
  marks: { flexDirection: 'row' },
  name: { flex: 1, fontSize: 15, lineHeight: 19 },
  unlinked: { paddingHorizontal: 15, paddingBottom: 12, paddingTop: 4 },
});
