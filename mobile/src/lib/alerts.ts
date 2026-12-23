/** Looks for new alerts while the app is closed and shows them as local notifications. The phone decides when it runs. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as BackgroundTask from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { productIdFromUrl } from '@/features/notifications/parse';
import { api, hasToken, isWeb } from './api';
import { translate } from './i18n';
import { savedLang } from './prefs';
import { restoreSession } from './session';
import type { Notice } from './types';

const TASK = 'hm.alerts';
const LAST = 'hm.alerts.last';
const ON = 'hm.alerts.on';
const CHANNEL = 'deals';
const MANY = 3;

/** Which notices to show. Nothing on the first run, and one summary instead of a pile. */
export function planAlerts(notices: Notice[], lastId: number | null): { show: Notice[]; summary: number; lastId: number } {
  const highest = Math.max(lastId ?? 0, ...notices.map((n) => n.id));
  const fresh = lastId === null ? [] : notices.filter((n) => !n.read && n.id > lastId);
  return fresh.length > MANY ? { show: [], summary: fresh.length, lastId: highest } : { show: fresh, summary: 0, lastId: highest };
}

const lastId = async () => {
  const raw = await AsyncStorage.getItem(LAST);
  return raw === null ? null : Number(raw);
};

const show = (title: string, body: string, url: string | null) => Notifications.scheduleNotificationAsync({
  content: { title, body, data: { url } },
  trigger: Platform.OS === 'android' ? { channelId: CHANNEL } : null,
});

/** `quiet` only notes what is already on screen, so it isn't announced later. */
export async function checkAlerts({ quiet = false } = {}): Promise<void> {
  if (!hasToken()) return;
  let notices: Notice[];
  try {
    notices = await api.get<Notice[]>('/notifications');
  } catch {
    return; // no signal: the next run tries again
  }
  const plan = planAlerts(notices, await lastId());
  await AsyncStorage.setItem(LAST, String(plan.lastId));
  if (quiet) return;
  const lang = await savedLang();
  for (const n of [...plan.show].reverse()) await show(n.title, n.body, n.url);
  if (plan.summary) await show('HyperMarket', translate(lang, 'watch.many', { n: plan.summary }), null);
}

if (!isWeb) {
  TaskManager.defineTask(TASK, async () => {
    try {
      if (!hasToken()) await restoreSession(); // the app may have been started only for this
      await checkAlerts();
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

export const alertsOn = async () => !isWeb && (await AsyncStorage.getItem(ON)) === '1';

export async function enableAlerts(): Promise<'on' | 'denied'> {
  if (isWeb) return 'denied';
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: translate(await savedLang(), 'watch.inbox'), importance: Notifications.AndroidImportance.DEFAULT });
  }
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return 'denied';
  await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 60 });
  await AsyncStorage.setItem(ON, '1');
  await checkAlerts({ quiet: true });
  return 'on';
}

export async function disableAlerts(): Promise<void> {
  await AsyncStorage.setItem(ON, '0');
  if (!isWeb && await TaskManager.isTaskRegisteredAsync(TASK)) await BackgroundTask.unregisterTaskAsync(TASK);
}

/** Asked once, the first time a product is watched; afterwards only from Settings. */
export async function offerAlerts(): Promise<void> {
  if (isWeb || (await AsyncStorage.getItem(ON)) !== null) return;
  if (await enableAlerts() === 'denied') await AsyncStorage.setItem(ON, '0');
}

/** Where a tapped alert leads. */
export const alertPath = (url: unknown) => {
  const id = productIdFromUrl(typeof url === 'string' ? url : null);
  return id ? `/product/${id}` as const : '/notifications' as const;
};
