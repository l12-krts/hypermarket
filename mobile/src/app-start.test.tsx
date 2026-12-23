import { act, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import * as SecureStore from 'expo-secure-store';
import { Text } from 'react-native';
import RootLayout from '@/app/_layout';
import { restoreSession } from '@/lib/session';
import { mockFetch, reply } from '@/lib/testing';

jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-network', () => ({ addNetworkStateListener: () => ({ remove() {} }), getNetworkStateAsync: async () => ({ isConnected: true }) }));
jest.mock('@/web-preview.css', () => ({}));

const page = (name: string) => () => <Text>{name}</Text>;
const start = async () => {
  await act(async () => { await restoreSession(); });
  await renderRouter({
    _layout: RootLayout, 'sign-in': page('sign-in'), auth: page('auth'), '(tabs)/index': page('home'),
    wallet: page('wallet'), notifications: page('notifications'), settings: page('settings'),
  }, { initialUrl: '/' });
};

test('a signed-out start shows the sign-in page', async () => {
  await SecureStore.deleteItemAsync('hm.token');
  await start();
  expect(await screen.findByText('sign-in')).toBeTruthy();
  expect(screen).toHavePathname('/sign-in');
});

test('a signed-in start shows Home', async () => {
  mockFetch().mockResolvedValue(reply({ id: 1, email: 'a@example.com', name: null, picture: null, lang: 'el', is_admin: false }));
  await SecureStore.setItemAsync('hm.token', 't');
  await start();
  expect(await screen.findByText('home')).toBeTruthy();
});
