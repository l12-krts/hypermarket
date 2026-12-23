import AsyncStorage from '@react-native-async-storage/async-storage';
import { createHash } from 'node:crypto';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import { api } from './api';
import { queryClient } from './cache';
import { completeSignIn, getSession, restoreSession, signIn, signOut } from './session';
import { mockFetch, reply } from './testing';

jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: jest.fn(async () => ({ type: 'cancel' })) }));
jest.mock('expo-crypto', () => {
  const c = require('node:crypto');
  return {
    CryptoDigestAlgorithm: { SHA256: 'sha256' },
    CryptoEncoding: { BASE64: 'base64' },
    getRandomBytes: (n: number) => new Uint8Array(c.randomBytes(n)),
    digestStringAsync: async (_a: string, s: string) => c.createHash('sha256').update(s).digest('base64'),
  };
});

const open = WebBrowser.openAuthSessionAsync as jest.Mock;
let fetchMock: ReturnType<typeof mockFetch>;

beforeEach(async () => {
  fetchMock = mockFetch();
  fetchMock.mockResolvedValue(reply({ token: 'tok', user: {} }));
  await signOut();
  fetchMock.mockClear();
  open.mockClear();
  open.mockResolvedValue({ type: 'cancel' });
});

test('starts Google sign-in with a PKCE challenge for the stored verifier', async () => {
  await signIn();
  const [url, redirect] = open.mock.calls[0];
  const verifier = (await SecureStore.getItemAsync('hm.verifier'))!;
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  expect(url).toBe(`https://api.test/api/auth/google/login?client=native&challenge=${challenge}`);
  expect(challenge).toHaveLength(43);
  expect(verifier).toMatch(/^[A-Za-z0-9_-]{43}$/);
  expect(redirect).toBe('hypermarket://auth');
  expect(getSession()).toEqual({ status: 'out', error: null });
});

test('a finished sign-in keeps the token on the phone', async () => {
  open.mockResolvedValue({ type: 'success', url: 'hypermarket://auth?code=c1' });
  await signIn();
  expect(getSession().status).toBe('in');
  expect(await SecureStore.getItemAsync('hm.token')).toBe('tok');
  expect(await SecureStore.getItemAsync('hm.verifier')).toBeNull();
  await api.get('/cards').catch(() => {});
  expect(fetchMock.mock.calls.at(-1)![1].headers).toMatchObject({ Authorization: 'Bearer tok' });
});

test('the same link arriving twice is exchanged once', async () => {
  await signIn();
  const url = 'hypermarket://auth?code=c2';
  expect(await Promise.all([completeSignIn(url), completeSignIn(url)])).toEqual(['ok', 'ok']);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(JSON.parse(fetchMock.mock.calls[0][1].body as string)).toMatchObject({ code: 'c2' });
});

test('an email without access is explained and nothing is exchanged', async () => {
  open.mockResolvedValue({ type: 'success', url: 'hypermarket://auth?error=not_allowed' });
  await signIn();
  expect(getSession()).toEqual({ status: 'out', error: 'not_allowed' });
  expect(fetchMock).not.toHaveBeenCalled();
});

test('a link nobody asked for is ignored', async () => {
  expect(await completeSignIn('hypermarket://auth?code=evil')).toBe('ignored');
  expect(await completeSignIn('hypermarket://product/1')).toBe('ignored');
  expect(fetchMock).not.toHaveBeenCalled();
});

test('signing out clears everything, even when the server cannot be reached', async () => {
  open.mockResolvedValue({ type: 'success', url: 'hypermarket://auth?code=c3' });
  await signIn();
  queryClient.setQueryData(['cards'], [{ id: 1 }]);
  await AsyncStorage.setItem('hm.cache', '{"cards":1}');
  fetchMock.mockRejectedValue(new Error('offline'));
  await signOut();
  expect(getSession().status).toBe('out');
  expect(await SecureStore.getItemAsync('hm.token')).toBeNull();
  expect(await AsyncStorage.getItem('hm.cache')).toBeNull();
  expect(queryClient.getQueryData(['cards'])).toBeUndefined();
});

test('the session comes back after a restart, without the network', async () => {
  await SecureStore.setItemAsync('hm.token', 'saved');
  fetchMock.mockRejectedValue(new Error('offline'));
  await restoreSession();
  expect(getSession().status).toBe('in');
});
