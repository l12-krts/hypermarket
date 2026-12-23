import { pctOff, type Lang } from '@/lib/format';
import type { DealType, Listing } from '@/lib/types';

export type DealInfo = Pick<Listing, 'deal_type' | 'deal_text' | 'price' | 'old_price' | 'points'> & { spend_threshold?: number | null };

export const isPoints = (type: DealType | null) => type === 'points' || type === 'spend_get';

/** A deal in a few characters: "6€ → 67 πόντοι" instead of the shop's long sentence. */
export function dealShort(l: DealInfo, lang: Lang): string {
  const off = pctOff(l.price, l.old_price);
  const text = l.deal_text ?? '';
  if (isPoints(l.deal_type)) {
    const spend = l.spend_threshold ?? Number(text.match(/(\d+(?:[.,]\d+)?)\s*€/)?.[1]?.replace(',', '.') ?? NaN);
    const pts = lang === 'el' ? 'πόντοι' : 'pts';
    if (l.points && Number.isFinite(spend)) return `${spend}€ → ${l.points} ${pts}`;
    if (l.points) return `+${l.points} ${pts}`;
    return text;
  }
  if (off && (!text || l.deal_type === 'percent' || l.deal_type === 'other' || l.deal_type === 'price_cut')) return `-${off}%`;
  return text;
}
