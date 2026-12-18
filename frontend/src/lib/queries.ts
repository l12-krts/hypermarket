import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type BonusDeal, type Card, type Chain, type Flyer, type Notice, type OfferItem, type Product, type ShoppingList, type User, type WatchItem } from './api';

export const useMe = () =>
  useQuery({ queryKey: ['me'], queryFn: () => api.get<User>('/auth/me'), retry: false, staleTime: 5 * 60_000 });

export const useAuthConfig = () =>
  useQuery({ queryKey: ['auth-config'], queryFn: () => api.get<{ google: boolean; dev_login: boolean }>('/auth/config') });

export const useChains = () => {
  const q = useQuery({ queryKey: ['chains'], queryFn: () => api.get<Chain[]>('/chains'), staleTime: Infinity });
  const map: Record<string, Chain> = {};
  for (const c of q.data ?? []) map[c.key] = c;
  return { list: q.data ?? [], map };
};

export const useStatus = () =>
  useQuery({
    queryKey: ['status'],
    queryFn: () => api.get<{ scrape_time: string; timezone: string; last_scrape: string | null; daily_running: boolean; daily_progress: string }>('/status'),
    refetchInterval: (q) => (q.state.data?.daily_running ? 5000 : 60_000),
  });

type SearchRes = { query: string; status: 'running' | 'done' | 'stale' | 'none'; results: Product[] };

export const useSearch = (q: string) =>
  useQuery({
    queryKey: ['search', q],
    queryFn: () => api.get<SearchRes>(`/search?q=${encodeURIComponent(q)}`),
    enabled: q.trim().length >= 2,
    placeholderData: keepPreviousData,
    // Live scraping fills results in over a few seconds: keep polling while it runs.
    refetchInterval: (query) => (query.state.data?.status === 'running' ? 1500 : false),
  });

export const useProduct = (id: number | null) =>
  useQuery({ queryKey: ['product', id], queryFn: () => api.get<Product>(`/products/${id}`), enabled: id != null });

export const useOffers = (chain: string | null, kind: string | null) =>
  useQuery({
    queryKey: ['offers', chain, kind],
    queryFn: () => api.get<OfferItem[]>(`/offers?limit=120${chain ? `&chain=${chain}` : ''}${kind ? `&kind=${kind}` : ''}`),
    placeholderData: keepPreviousData,
  });

export const useDeals = (chain: string | null, weeksBack: number) =>
  useQuery({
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

export function useWatchToggle() {
  const qc = useQueryClient();
  const add = useMutation({
    mutationFn: (productId: number) => api.post('/watchlist', { product_id: productId }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['watchlist'] }),
  });
  const remove = useMutation({
    mutationFn: (watchId: number) => api.del(`/watchlist/${watchId}`),
    onMutate: async (watchId) => {
      await qc.cancelQueries({ queryKey: ['watchlist'] });
      const prev = qc.getQueryData<WatchItem[]>(['watchlist']);
      qc.setQueryData<WatchItem[]>(['watchlist'], (old) => old?.filter((w) => w.id !== watchId));
      return { prev };
    },
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(['watchlist'], ctx.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: ['watchlist'] }),
  });
  return { add, remove };
}

export function useAddToList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { product_id?: number; text?: string; qty?: number; listId?: number }) =>
      api.post<ShoppingList>(`/lists/${body.listId ?? 0}/items`, { product_id: body.product_id, text: body.text, qty: body.qty ?? 1 }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['lists'] }),
  });
}
