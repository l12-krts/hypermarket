import { StyleSheet, View } from 'react-native';
import { eur } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import type { BonusDeal } from '@/lib/types';
import { useTheme } from '@/theme/useTheme';
import { Txt } from '@/ui/Text';
import { dealShort, isPoints, type DealInfo } from './dealText';

/** Green for money off, purple for points. */
export function DealPill({ deal }: { deal: DealInfo }) {
  const { c } = useTheme();
  const { lang } = useI18n();
  const text = dealShort(deal, lang);
  if (!text) return null;
  const points = isPoints(deal.deal_type);
  return <Pill text={text} bg={points ? c.pointsSoft : c.accentFill} fg={points ? c.points : c.accentFg} />;
}

/** "Με αγορές 12 € → +200 πόντοι" */
export function PointsPill({ deal: d }: { deal: BonusDeal }) {
  const { c } = useTheme();
  const { t } = useI18n();
  const gain = d.points ? t('deals.get', { n: d.points }) : d.points_value ? t('deals.getEur', { v: eur(d.points_value) }) : d.text;
  const text = d.spend_threshold ? `${t('deals.spend', { v: eur(d.spend_threshold, d.spend_threshold % 1 ? 2 : 0) })} → ${gain}` : gain;
  if (!isPoints(d.type)) return <DealPill deal={{ deal_type: d.type, deal_text: d.text, price: d.price ?? 0, old_price: d.old_price, points: d.points }} />;
  return <Pill text={text} bg={c.pointsSoft} fg={c.points} lines={2} />;
}

function Pill({ text, bg, fg, lines = 1 }: { text: string; bg: string; fg: string; lines?: number }) {
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Txt numberOfLines={lines} weight="700" color={fg} maxFontSizeMultiplier={1.3} style={styles.text}>{text}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { alignSelf: 'flex-start', maxWidth: '100%', borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2 },
  text: { fontSize: 13, lineHeight: 17 },
});
