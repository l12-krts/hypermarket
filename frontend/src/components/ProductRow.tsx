import type { Product } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { ChainDot, ChainName, DealPill, OldPrice, Price, ProductImage } from './ui';

/** One product in a list: image, name, cheapest store, and a dot per store that sells it. */
export function ProductRow({ p, onOpen, index = 0 }: { p: Product; onOpen: (id: number) => void; index?: number }) {
  const { t } = useI18n();
  const fresh = p.listings.filter((l) => !l.stale);
  const best = (fresh.length ? fresh : p.listings)[0];
  const deal = p.listings.find((l) => l.on_offer && (l.deal_text || l.old_price));
  return (
    <button
      onClick={() => onOpen(p.id)}
      className="enter pressable surface flex w-full items-center gap-3 p-3 text-left"
      style={{ ['--i' as string]: index }}
    >
      <ProductImage src={p.image} alt={p.name} />
      <div className="min-w-0 flex-1">
        <div className="line-clamp-2 text-[15px] font-medium leading-[1.25]">{p.name}</div>
        <div className="mt-1.5 flex min-w-0 items-center gap-2">
          {deal ? <DealPill l={deal} compact /> : (
            <span className="text-[12.5px] text-muted">{p.chains === 1 ? t('search.inStore') : t('search.inStores', { n: p.chains })}</span>
          )}
          <span className="flex -space-x-0.5">
            {[...new Set(p.listings.map((l) => l.chain))].slice(0, 6).map((c) => (
              <span key={c} className="rounded-full ring-2 ring-card"><ChainDot chain={c} size={8} /></span>
            ))}
          </span>
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end">
        {p.chains > 1 && <span className="text-[11px] font-medium uppercase tracking-wide text-subtle">{t('search.from')}</span>}
        <Price value={p.best_price} size="md" className={deal ? 'text-accent' : ''} />
        {best && (best.old_price ? <OldPrice value={best.old_price} /> : <ChainName chain={best.chain} className="max-w-[92px] truncate text-[12px] text-muted" />)}
      </div>
    </button>
  );
}
