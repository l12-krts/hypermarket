/**
 * Typed client for the HyperMarket REST API. Plain JSON over /api — the planned Expo app can reuse
 * these types and endpoints unchanged (it would send the session cookie the same way).
 */

export type Chain = { key: string; name: string; name_en: string; color: string; website: string; card: string | null; note: string | null; logo: string | null; wordmark: string | null };

export type Listing = {
  id: number; chain: string; source: string; price: number; old_price: number | null; unit_price: number | null;
  unit: string | null; url: string | null; on_offer: boolean; deal_type: DealType | null; deal_text: string | null;
  points: number | null; points_value: number | null; seen_at: string; stale: boolean;
};

export type DealType = 'percent' | 'price_cut' | 'multibuy' | 'points' | 'spend_get' | 'other';

export type Product = {
  id: number; name: string; brand: string | null; size: string | null; ean: string | null; image: string | null;
  category: string | null; best_price: number | null; best_chain: string | null; on_offer: boolean; chains: number;
  listings: Listing[]; history?: Record<string, { day: string; price: number }[]>;
};

export type OfferItem = Listing & { product: { id: number; name: string; image: string | null } };

export type BonusDeal = {
  id: number; chain: string; type: DealType; title: string; text: string; product_id: number | null; url: string | null;
  image: string | null; points: number | null; points_value: number | null; spend_threshold: number | null;
  price: number | null; old_price: number | null; first_seen: string; last_seen: string; active: boolean;
};

export type Flyer = {
  id: number; chain: string; chain_name: string; title: string; url: string; embed_url: string | null; cover: string | null;
  pdf_url: string | null; pages: string[]; first_seen: string; last_seen: string; current: boolean;
};

export type User = { id: number; email: string; name: string | null; picture: string | null; lang: 'el' | 'en'; is_admin: boolean };

export type WatchItem = { id: number; target_price: number | null; notify_sale: boolean; notify_points: boolean; created_at: string; product: Product };

export type Card = { id: number; chain: string; number: string; format: string; label: string | null; position: number };

export type ShoppingList = { id: number; name: string; items: { id: number; text: string; qty: number; checked: boolean; product: Product | null }[] };

export type Optimization = {
  stores: { chain: string; total: number; found: number; missing: number[] }[];
  best_single: { chain: string; total: number; found: number; missing: number[] } | null;
  best_pair: { chains: [string, string]; total: number; missing: number[]; assign: Record<string, string> } | null;
  cheapest_anywhere: number;
  unlinked: string[];
};

export type Notice = { id: number; title: string; body: string; url: string | null; read: boolean; created_at: string };

export type SourceHealth = {
  key: string; name: string; kind: string; homepage: string; enabled: boolean; needs_browser: boolean;
  disabled_reason: string | null; listings: number; last_ok: string | null;
  last_run: { task: string; ok: boolean; items: number; error: string | null; at: string } | null;
};

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    credentials: 'include',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    let msg = res.statusText;
    try {
      msg = (await res.json()).detail ?? msg;
    } catch { /* not json */ }
    throw new ApiError(res.status, typeof msg === 'string' ? msg : JSON.stringify(msg));
  }
  return res.json() as Promise<T>;
}

export const api = {
  get: <T,>(p: string) => request<T>('GET', p),
  post: <T,>(p: string, b?: unknown) => request<T>('POST', p, b ?? {}),
  patch: <T,>(p: string, b: unknown) => request<T>('PATCH', p, b),
  del: <T,>(p: string) => request<T>('DELETE', p),
};
