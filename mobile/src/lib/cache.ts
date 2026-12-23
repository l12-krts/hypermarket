/** Server data, kept on the phone so the wallet, list and deals open without a signal. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { defaultShouldDehydrateQuery, focusManager, onlineManager, QueryClient, type QueryKey } from '@tanstack/react-query';
import type { PersistQueryClientProviderProps } from '@tanstack/react-query-persist-client';
import Constants from 'expo-constants';
import * as Network from 'expo-network';
import { AppState } from 'react-native';
import { ApiError, isWeb } from './api';

const MONTH = 30 * 24 * 60 * 60_000;
const SAVED = new Set(['me', 'chains', 'status', 'offers', 'deals', 'flyers', 'watchlist', 'cards', 'lists', 'notifications', 'product']);

export const shouldPersist = (key: QueryKey) => SAVED.has(String(key[0]));

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: Infinity, // kept until sign-out; a 30-day timer would overflow and drop everything at once
      staleTime: 30_000,
      retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
});

export const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: 'hm.cache' });

export const persistOptions: PersistQueryClientProviderProps['persistOptions'] = {
  persister,
  maxAge: MONTH,
  buster: Constants.expoConfig?.version ?? '',
  dehydrateOptions: {
    shouldDehydrateQuery: (q) => defaultShouldDehydrateQuery(q) && shouldPersist(q.queryKey),
    shouldDehydrateMutation: () => false,
  },
};

export async function clearCache() {
  queryClient.clear();
  await persister.removeClient();
}

/** Tells the query library when the phone is online and when the app is in front. */
export function watchPhone() {
  if (isWeb) return; // browsers report both already
  onlineManager.setEventListener((setOnline) => {
    const sub = Network.addNetworkStateListener((s) => setOnline(s.isConnected !== false));
    Network.getNetworkStateAsync().then((s) => setOnline(s.isConnected !== false)).catch(() => {});
    return () => sub.remove();
  });
  AppState.addEventListener('change', (s) => focusManager.setFocused(s === 'active'));
}
