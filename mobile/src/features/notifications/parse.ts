/** "6,50" or "6.50 €" → 6.5. Null for anything that is not a price. */
export function parseTarget(text: string): number | null {
  const m = text.replace('€', '').trim().match(/^\d{1,4}(?:[.,]\d{1,2})?$/);
  const v = m ? Number(m[0].replace(',', '.')) : 0;
  return v > 0 ? v : null;
}

/** Notifications point at "/product/12". */
export function productIdFromUrl(url: string | null | undefined): number | null {
  const m = url?.match(/^\/product\/(\d+)$/);
  return m ? Number(m[1]) : null;
}
