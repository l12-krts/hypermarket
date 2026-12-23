import type { BonusDeal } from '@/lib/types';
import { byChain, inRows } from './group';

test('groups deals by chain, the fullest first', () => {
  const deals = [{ id: 1, chain: 'ab' }, { id: 2, chain: 'lidl' }, { id: 3, chain: 'lidl' }] as BonusDeal[];
  expect(byChain(deals).map(([c, ds]) => [c, ds.map((d) => d.id)])).toEqual([['lidl', [2, 3]], ['ab', [1]]]);
});
test('cuts a list into rows', () => {
  expect(inRows([1, 2, 3], 2)).toEqual([[1, 2], [3]]);
  expect(inRows([], 2)).toEqual([]);
});
