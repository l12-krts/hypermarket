import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { alertPath, checkAlerts, planAlerts } from './alerts';
import { setToken } from './api';
import { mockFetch, reply } from './testing';
import type { Notice } from './types';

const notice = (id: number, read = false): Notice => ({ id, title: `t${id}`, body: '', url: `/product/${id}`, read, created_at: '' });
const shown = () => jest.mocked(Notifications.scheduleNotificationAsync).mock.calls.map(([n]) => n.content.title);
beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  setToken('t');
});

test('plans what to show', () => {
  expect(planAlerts([notice(5), notice(4)], null)).toEqual({ show: [], summary: 0, lastId: 5 });
  expect(planAlerts([notice(5), notice(4, true), notice(3)], 3).show.map((n) => n.id)).toEqual([5]);
  expect(planAlerts([4, 3, 2, 1].map((i) => notice(i)), 0)).toEqual({ show: [], summary: 4, lastId: 4 });
  expect(planAlerts([], 7).lastId).toBe(7);
});

test('shows each alert once, and nothing on the first run', async () => {
  const f = mockFetch();
  f.mockResolvedValue(reply([notice(1)]));
  await checkAlerts();
  expect(shown()).toEqual([]);
  f.mockResolvedValue(reply([notice(3), notice(2), notice(1)]));
  await checkAlerts();
  await checkAlerts();
  expect(shown()).toEqual(['t2', 't3']);
});

test('no signal changes nothing, and without a sign-in it does not ask', async () => {
  await AsyncStorage.setItem('hm.alerts.last', '2');
  const f = mockFetch();
  f.mockRejectedValue(new Error('offline'));
  await checkAlerts();
  expect(await AsyncStorage.getItem('hm.alerts.last')).toBe('2');
  f.mockClear();
  setToken(null);
  await checkAlerts();
  expect(f).not.toHaveBeenCalled();
});

test('a tapped alert opens its product, or the list of alerts', () => {
  expect(alertPath('/product/12')).toBe('/product/12');
  expect(alertPath(null)).toBe('/notifications');
});
