/** Changes to a shopping list, applied on the phone before the server answers. */
import type { ListItem, Product, ShoppingList } from '@/lib/types';

export type ItemPatch = { checked?: boolean; qty?: number };
export type NewItem = { product: Product | null; text: string; qty: number };

export const applyPatch = (list: ShoppingList, id: number, body: ItemPatch): ShoppingList => ({
  ...list,
  items: list.items.map((i) => (i.id === id ? { ...i, ...body } : i)).filter((i) => i.qty > 0),
});

export const removeItems = (list: ShoppingList, ids: number[]): ShoppingList => ({
  ...list,
  items: list.items.filter((i) => !ids.includes(i.id)),
});

/** Puts these items back as they were, leaving everything else alone. */
export function restoreItems(list: ShoppingList, before: ShoppingList, ids: number[]): ShoppingList {
  const items = [...list.items];
  before.items.forEach((old, index) => {
    if (!ids.includes(old.id)) return;
    const at = items.findIndex((i) => i.id === old.id);
    if (at >= 0) items[at] = old;
    else items.splice(Math.min(index, items.length), 0, old);
  });
  return { ...list, items };
}

/** The server also raises the quantity when the product is already waiting on the list. */
export function addItem(list: ShoppingList, item: NewItem, tempId: number): ShoppingList {
  const same = item.product && list.items.find((i) => !i.checked && i.product?.id === item.product!.id);
  if (same) return applyPatch(list, same.id, { qty: same.qty + item.qty });
  const added: ListItem = { id: tempId, checked: false, ...item };
  const firstChecked = list.items.findIndex((i) => i.checked);
  const items = [...list.items];
  items.splice(firstChecked < 0 ? items.length : firstChecked, 0, added);
  return { ...list, items };
}
