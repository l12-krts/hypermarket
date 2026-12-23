/** The search text. Shared, because the field sits in the tab bar and the results are a screen. */
import { useSyncExternalStore } from 'react';

let query = '';
const listeners = new Set<() => void>();

export const getQuery = () => query;
export function setQuery(q: string) {
  if (q === query) return;
  query = q;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};
export const useQueryText = () => useSyncExternalStore(subscribe, getQuery, getQuery);
