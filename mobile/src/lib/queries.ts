/** Everything the screens read and change. Same keys and polling as the web app. */
import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { addItem, applyPatch, removeItems, restoreItems, type ItemPatch } from '@/features/list/listState';
import { api } from './api';
import type {
  BonusDeal, Card, Chain, Flyer, Notice, OfferItem, Optimization, Product, SearchResult, ShoppingList, Status, User, WatchItem,
} from './types';

// ── Reading ─────────────────────────────────────────────────────────────

export const useMe = () => useQuery({ queryKey: ['me'], queryFn: () => api.get<User>('/auth/me'), staleTime: 5 * 60_000 });

export function useChains() {
  const q = useQuery({ queryKey: ['chains'], queryFn: () => api.get<Chain[]>('/chains'), staleTime: 24 * 60 * 60_000 });
  const map: Record<string, Chain | undefined> = {};
  for (const c of q.data ?? []) map[c.key] = c;
  return { list: q.data ?? [], map };
}

export const useStatus = () => useQuery({
  queryKey: ['status'],
  queryFn: () => api.get<Status>('/status'),
  refetchInterval: (q) => (q.state.data?.daily_running ? 5000 : 60_000),
});

export const useSearch = (q: string) => useQuery({
  queryKey: ['search', q],
  queryFn: () => api.get<SearchResult>(`/search?q=${encodeURIComponent(q)}`),
  enabled: q.trim().length >= 2,
  gcTime: 5 * 60_000,
  placeholderData: keepPreviousData,
  // Live scraping fills results in over a few seconds: keep asking while it runs.
  refetchInterval: (query) => (query.state.data?.status === 'running' ? 1500 : false),
});

export const useProduct = (id: number | null) =>
  useQuery({ queryKey: ['product', id], queryFn: () => api.get<Product>(`/products/${id}`), enabled: id != null });

export const useOffers = (chain: string | null, kind: string | null) => useQuery({
  queryKey: ['offers', chain, kind],
  queryFn: () => api.get<OfferItem[]>(`/offers?limit=120${chain ? `&chain=${chain}` : ''}${kind ? `&kind=${kind}` : ''}`),
  placeholderData: keepPreviousData,
});

export const useDeals = (chain: string | null, weeksBack: number) => useQuery({
  queryKey: ['deals', chain, weeksBack],
  queryFn: () => api.get<BonusDeal[]>(`/deals?weeks_back=${weeksBack}${chain ? `&chain=${chain}` : ''}`),
  placeholderData: keepPreviousData,
});

export const useFlyers = (archive: boolean) =>
  useQuery({ queryKey: ['flyers', archive], queryFn: () => api.get<Flyer[]>(`/flyers?archive=${archive}`) });

export const useWatchlist = () => useQuery({ queryKey: ['watchlist'], queryFn: () => api.get<WatchItem[]>('/watchlist') });
export const useCards = () => useQuery({ queryKey: ['cards'], queryFn: () => api.get<Card[]>('/cards') });
export const useLists = () => useQuery({ queryKey: ['lists'], queryFn: () => api.get<ShoppingList[]>('/lists') });
export const useNotifications = () =>
  useQuery({ queryKey: ['notifications'], queryFn: () => api.get<Notice[]>('/notifications'), refetchInterval: 120_000 });

export function useOptimize(list: ShoppingList | undefined) {
  const open = list?.items.filter((i) => !i.checked && i.id > 0) ?? [];
  return useQuery({
    queryKey: ['optimize', list?.id, open.map((i) => `${i.id}:${i.qty}`).join(',')],
    queryFn: () => api.get<Optimization>(`/lists/${list!.id}/optimize`),
    enabled: open.some((i) => i.product),
    placeholderData: keepPreviousData,
  });
}

// ── Shopping list ───────────────────────────────────────────────────────
// Changes show at once. The shared scope sends them one at a time, in order, also after being offline.

const LIST = { mutationKey: ['list'], scope: { id: 'list' } };
const temp = { id: 0 };

const editList = (qc: QueryClient, edit: (l: ShoppingList) => ShoppingList) =>
  qc.setQueryData<ShoppingList[]>(['lists'], (all) => all?.map((l, i) => (i === 0 ? edit(l) : l)));

async function begin(qc: QueryClient, edit: (l: ShoppingList) => ShoppingList) {
  await qc.cancelQueries({ queryKey: ['lists'] });
  const before = qc.getQueryData<ShoppingList[]>(['lists'])?.[0];
  editList(qc, edit);
  return { before };
}

/** The server's list replaces ours only when no newer change is still waiting. */
const isLast = (qc: QueryClient) => qc.isMutating({ mutationKey: ['list'] }) <= 1;
const settle = (qc: QueryClient, server: ShoppingList) => { if (isLast(qc)) editList(qc, () => server); };
const refresh = (qc: QueryClient) => (isLast(qc) ? qc.invalidateQueries({ queryKey: ['lists'] }) : undefined);

export function usePatchItem(listId: number) {
  const qc = useQueryClient();
  return useMutation({
    ...LIST,
    mutationFn: (v: { id: number; body: ItemPatch }) => api.patch<ShoppingList>(`/lists/${listId}/items/${v.id}`, v.body),
    onMutate: (v) => begin(qc, (l) => applyPatch(l, v.id, v.body)),
    onError: (_e, v, ctx) => {
      if (ctx?.before) editList(qc, (l) => restoreItems(l, ctx.before!, [v.id]));
      refresh(qc);
    },
    onSuccess: (l) => settle(qc, l),
  });
}

export function useDeleteItem(listId: number) {
  const qc = useQueryClient();
  return useMutation({
    ...LIST,
    mutationFn: (id: number) => api.del<ShoppingList>(`/lists/${listId}/items/${id}`),
    onMutate: (id) => begin(qc, (l) => removeItems(l, [id])),
    onError: (_e, id, ctx) => {
      if (ctx?.before) editList(qc, (l) => restoreItems(l, ctx.before!, [id]));
      refresh(qc);
    },
    onSuccess: (l) => settle(qc, l),
  });
}

export function useClearChecked(listId: number) {
  const qc = useQueryClient();
  const checked = (l: ShoppingList) => l.items.filter((i) => i.checked).map((i) => i.id);
  return useMutation({
    ...LIST,
    mutationFn: () => api.post<ShoppingList>(`/lists/${listId}/clear-checked`),
    onMutate: () => begin(qc, (l) => removeItems(l, checked(l))),
    onError: (_e, _v, ctx) => {
      if (ctx?.before) editList(qc, (l) => restoreItems(l, ctx.before!, checked(ctx.before!)));
      refresh(qc);
    },
    onSuccess: (l) => settle(qc, l),
  });
}

/** Items added here have a negative id until the server answers. */
export function useAddToList() {
  const qc = useQueryClient();
  return useMutation({
    ...LIST,
    mutationFn: (v: { product?: Product; text?: string; qty?: number }) =>
      api.post<ShoppingList>('/lists/0/items', { product_id: v.product?.id, text: v.text, qty: v.qty ?? 1 }),
    onMutate: (v) => begin(qc, (l) =>
      addItem(l, { product: v.product ?? null, text: v.text ?? v.product?.name ?? '', qty: v.qty ?? 1 }, --temp.id)),
    onError: (_e, _v, ctx) => {
      if (ctx?.before) editList(qc, (l) => restoreItems(removeItems(l, newIds(l, ctx.before!)), ctx.before!, ctx.before!.items.map((i) => i.id)));
      refresh(qc);
    },
    onSuccess: (l) => settle(qc, l),
  });
}
const newIds = (now: ShoppingList, before: ShoppingList) =>
  now.items.filter((i) => i.id < 0 && !before.items.some((b) => b.id === i.id)).map((i) => i.id);

// ── Watchlist, cards, notifications ─────────────────────────────────────

/** Changes a cached list at once, and puts it back if the server refuses. */
function useOptimistic<T, V, R>(key: string, send: (v: V) => Promise<R>, edit: (old: T[], v: V) => T[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: send,
    scope: { id: key },
    onMutate: async (v: V) => {
      await qc.cancelQueries({ queryKey: [key] });
      const before = qc.getQueryData<T[]>([key]);
      qc.setQueryData<T[]>([key], (old) => old && edit(old, v));
      return { before };
    },
    onError: (_e, _v, ctx) => { if (ctx?.before) qc.setQueryData([key], ctx.before); },
    onSettled: () => { qc.invalidateQueries({ queryKey: [key] }); },
  });
}

export type WatchChange = Pick<WatchItem, 'target_price' | 'notify_sale' | 'notify_points'>;

export const useWatchToggle = () => ({
  add: useOptimistic<WatchItem, Product, unknown>(
    'watchlist',
    (p) => api.post('/watchlist', { product_id: p.id }),
    (old, p) => [{ id: --temp.id, target_price: null, notify_sale: true, notify_points: true, created_at: new Date().toISOString(), product: p }, ...old],
  ),
  remove: useOptimistic<WatchItem, number, unknown>(
    'watchlist',
    (id) => api.del(`/watchlist/${id}`),
    (old, id) => old.filter((w) => w.id !== id),
  ),
});

export const useSaveWatch = () => useOptimistic<WatchItem, { product_id: number } & WatchChange, unknown>(
  'watchlist',
  (v) => api.post('/watchlist', v),
  (old, { product_id, ...change }) => old.map((w) => (w.product.id === product_id ? { ...w, ...change } : w)),
);

export function useCardMutations() {
  const qc = useQueryClient();
  const add = useMutation({
    mutationFn: (v: { chain: string; number: string; format: string; label: string | null }) => api.post<Card>('/cards', v),
    onSuccess: (card) => {
      qc.setQueryData<Card[]>(['cards'], (old) => [...(old ?? []).filter((c) => c.id !== card.id), card]);
      qc.invalidateQueries({ queryKey: ['cards'] });
    },
  });
  const remove = useOptimistic<Card, number, unknown>(
    'cards',
    (id) => api.del(`/cards/${id}`),
    (old, id) => old.filter((c) => c.id !== id),
  );
  return { add, remove };
}

export const useMarkRead = () => useOptimistic<Notice, void, unknown>(
  'notifications',
  () => api.post('/notifications/read'),
  (old) => old.map((n) => ({ ...n, read: true })),
);
