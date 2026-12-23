/** Who is signed in. The token lives in the Keychain / Android Keystore. */
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import { useSyncExternalStore } from 'react';
import { API_URL, api, isWeb, onSignedOut, setToken } from './api';
import { clearCache } from './cache';

const TOKEN = 'hm.token';
const VERIFIER = 'hm.verifier';
const REDIRECT = 'hypermarket://auth';
// Background checks run while the phone is locked, so the token must be readable then.
const KEYCHAIN = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK };

type Session = { status: 'loading' | 'in' | 'out'; error: 'not_allowed' | 'failed' | null };
type SignInResult = 'ok' | 'not_allowed' | 'failed' | 'ignored';

let session: Session = { status: 'loading', error: null };
const listeners = new Set<() => void>();
function update(next: Session) {
  session = next;
  listeners.forEach((l) => l());
}

export const getSession = () => session;

async function forget() {
  setToken(null);
  update({ status: 'out', error: null });
  await Promise.all([
    clearCache(),
    ...(isWeb ? [] : [SecureStore.deleteItemAsync(TOKEN), SecureStore.deleteItemAsync(VERIFIER)]),
  ]);
}
onSignedOut(forget);

export async function restoreSession() {
  if (isWeb) {
    const ok = await api.get('/auth/me').then(() => true, () => false);
    return update({ status: ok ? 'in' : 'out', error: null });
  }
  const token = await SecureStore.getItemAsync(TOKEN).catch(() => null);
  setToken(token);
  update({ status: token ? 'in' : 'out', error: null });
}

const base64url = (b64: string) => b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function signIn() {
  update({ status: 'out', error: null });
  try {
    const verifier = base64url(btoa(String.fromCharCode(...Crypto.getRandomBytes(32))));
    const digest = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, { encoding: Crypto.CryptoEncoding.BASE64 });
    await SecureStore.setItemAsync(VERIFIER, verifier, KEYCHAIN); // saved first: Android may close the app behind the browser
    const url = `${API_URL}/api/auth/google/login?client=native&challenge=${base64url(digest)}`;
    const result = await WebBrowser.openAuthSessionAsync(url, REDIRECT);
    if (result.type === 'success') await completeSignIn(result.url);
  } catch {
    update({ status: 'out', error: 'failed' });
  }
}

const exchanges = new Map<string, Promise<SignInResult>>();

/** Finishes sign-in from the link the browser returns with. Android can deliver the same link twice. */
export async function completeSignIn(url: string): Promise<SignInResult> {
  if (url !== REDIRECT && !url.startsWith(`${REDIRECT}?`)) return 'ignored';
  const params = new URLSearchParams(url.split('?')[1]?.split('#')[0]);
  const error = params.get('error');
  if (error) {
    const result = error === 'not_allowed' ? 'not_allowed' : 'failed';
    if (session.status !== 'in') update({ status: 'out', error: result });
    return result;
  }
  const code = params.get('code');
  if (!code) return 'ignored';
  if (!exchanges.has(code)) exchanges.set(code, exchange(code));
  return exchanges.get(code)!;
}

async function exchange(code: string): Promise<SignInResult> {
  const verifier = await SecureStore.getItemAsync(VERIFIER);
  if (!verifier) return 'ignored'; // no sign-in was started here
  try {
    const { token } = await api.post<{ token: string }>('/auth/native/token', { code, verifier });
    await SecureStore.setItemAsync(TOKEN, token, KEYCHAIN);
    await SecureStore.deleteItemAsync(VERIFIER);
    setToken(token);
    update({ status: 'in', error: null });
    return 'ok';
  } catch {
    update({ status: 'out', error: 'failed' });
    return 'failed';
  }
}

/** Web preview only: the server accepts this from this computer alone. */
export async function devSignIn(email: string) {
  try {
    await api.post('/auth/dev-login', { email });
    update({ status: 'in', error: null });
  } catch {
    update({ status: 'out', error: 'failed' });
  }
}

export async function signOut() {
  const told = api.post('/auth/logout').catch(() => {}); // the request already carries the token
  if (isWeb) await told;
  await forget();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};

export function useSession() {
  return { ...useSyncExternalStore(subscribe, getSession, getSession), signIn, signOut };
}
