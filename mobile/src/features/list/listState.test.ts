import type { ShoppingList } from '@/lib/types';
import { addItem, applyPatch, removeItems, restoreItems } from './listState';

const item = (id: number, over = {}) => ({ id, text: `i${id}`, qty: 1, checked: false, product: null, ...over });
const list = (...items: ReturnType<typeof item>[]): ShoppingList => ({ id: 1, name: 'L', items });
const ids = (l: ShoppingList) => l.items.map((i) => i.id);

test('patches one item, and quantity 0 removes it', () => {
  expect(applyPatch(list(item(1), item(2)), 2, { checked: true }).items[1].checked).toBe(true);
  expect(ids(applyPatch(list(item(1), item(2)), 1, { qty: 0 }))).toEqual([2]);
});

test('undo puts back only the items it changed', () => {
  const before = list(item(1), item(2), item(3));
  const after = applyPatch(removeItems(before, [2]), 3, { checked: true });
  const undone = restoreItems(after, before, [2]);
  expect(ids(undone)).toEqual([1, 2, 3]);
  expect(undone.items[2].checked).toBe(true);
});

test('adding a product already on the list raises its quantity', () => {
  const p = { id: 9 } as never;
  const l = addItem(list(item(1, { product: p })), { product: p, text: 'x', qty: 1 }, -1);
  expect(l.items).toHaveLength(1);
  expect(l.items[0].qty).toBe(2);
  expect(ids(addItem(l, { product: null, text: 'ψωμί', qty: 1 }, -1))).toEqual([1, -1]);
});
