/** The last things searched for, newest first. Kept on the phone only. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

const KEY = 'hm.recent';
const MAX = 8;

export function addRecent(list: string[], q: string): string[] {
  const text = q.trim();
  if (text.length < 2) return list;
  return [text, ...list.filter((x) => x.toLowerCase() !== text.toLowerCase())].slice(0, MAX);
}

export function useRecent() {
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => {
      const saved: unknown = JSON.parse(raw ?? '[]');
      if (Array.isArray(saved)) setRecent(saved.filter((x) => typeof x === 'string').slice(0, MAX));
    }).catch(() => {});
  }, []);
  const save = (next: string[]) => {
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
    return next;
  };
  const add = useCallback((q: string) => setRecent((old) => save(addRecent(old, q))), []);
  const clear = useCallback(() => setRecent(save([])), []);
  return { recent, add, clear };
}
