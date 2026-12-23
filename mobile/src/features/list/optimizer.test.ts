import type { Optimization } from '@/lib/types';
import { basket } from './optimizer';

const store = (chain: string, total: number, missing: number[] = []) => ({ chain, total, found: 3, missing });
const o: Optimization = {
  stores: [store('ab', 10), store('lidl', 12.5), store('bazaar', 4, [7])],
  best_single: store('ab', 10), best_pair: { chains: ['ab', 'lidl'], total: 9, missing: [], assign: {} }, cheapest_anywhere: 8.5, unlinked: ['ψωμί'],
};

test('compares only with shops that have as much of the list', () => {
  expect(basket(o)).toEqual({
    best: { chain: 'ab', total: 10, missing: 0 }, saves: 2.5,
    others: [{ chain: 'lidl', total: 12.5, missing: 0 }, { chain: 'bazaar', total: 4, missing: 1 }],
    pair: { chains: ['ab', 'lidl'], total: 9, missing: 0 }, lowest: 8.5, unlinked: 1,
  });
});
test('nothing to compare', () => {
  expect(basket(undefined)).toBeNull();
  expect(basket({ ...o, best_single: null })).toBeNull();
  expect(basket({ ...o, stores: [store('ab', 10)] })!.saves).toBe(0);
});
