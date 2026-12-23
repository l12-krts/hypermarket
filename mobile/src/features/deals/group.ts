import type { BonusDeal } from '@/lib/types';

/** Deals by chain, the chain with the most first. */
export function byChain(deals: BonusDeal[]): [string, BonusDeal[]][] {
  const groups: Record<string, BonusDeal[]> = {};
  for (const d of deals) (groups[d.chain] ??= []).push(d);
  return Object.entries(groups).sort((a, b) => b[1].length - a[1].length);
}

/** A list cut into rows of `n`. */
export const inRows = <T,>(items: T[], n: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / n) }, (_, i) => items.slice(i * n, (i + 1) * n));
