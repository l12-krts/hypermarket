import type { Optimization } from '@/lib/types';

export type StoreTotal = { chain: string; total: number; missing: number };
export type Basket = {
  best: StoreTotal;
  /** Against the dearest shop that has as much of the list. 0 when there is nothing to compare. */
  saves: number;
  others: StoreTotal[];
  pair: { chains: [string, string]; total: number; missing: number } | null;
  lowest: number;
  unlinked: number;
};

export function basket(o: Optimization | undefined): Basket | null {
  if (!o?.best_single) return null;
  const row = (s: Optimization['stores'][number]): StoreTotal => ({ chain: s.chain, total: s.total, missing: s.missing.length });
  const best = row(o.best_single);
  const same = o.stores.filter((s) => s.missing.length === best.missing);
  const dearest = Math.max(best.total, ...same.map((s) => s.total));
  return {
    best,
    saves: dearest - best.total >= 0.1 ? dearest - best.total : 0,
    others: o.stores.filter((s) => s.chain !== best.chain).slice(0, 4).map(row),
    pair: o.best_pair && { chains: o.best_pair.chains, total: o.best_pair.total, missing: o.best_pair.missing.length },
    lowest: o.cheapest_anywhere,
    unlinked: o.unlinked.length,
  };
}
