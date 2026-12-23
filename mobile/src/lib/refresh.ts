import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

/** Pull to refresh: loads these queries again. */
export function useRefresh(keys: string[] = []) {
  const qc = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all(keys.map((k) => qc.invalidateQueries({ queryKey: [k] }))).catch(() => {});
    setRefreshing(false);
  };
  return { refreshing, onRefresh };
}
