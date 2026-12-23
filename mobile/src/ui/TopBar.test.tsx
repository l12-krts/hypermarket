import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import { queryClient } from '@/lib/cache';
import { mockFetch, reply } from '@/lib/testing';
import { TopBar } from './TopBar';

jest.mock('expo-router', () => {
  const Link = ({ children }: { children: React.ReactNode }) => children;
  Link.AppleZoom = Link;
  return { Link, useRouter: () => ({}) };
});

const show = async (unread: number) => {
  const notices = Array.from({ length: unread + 1 }, (_, id) => ({ id, title: '', body: '', url: null, read: id === unread, created_at: '' }));
  mockFetch().mockResolvedValue(reply(notices));
  queryClient.setQueryData(['notifications'], notices);
  await render(<QueryClientProvider client={queryClient}><TopBar title="Αρχική" /></QueryClientProvider>);
};
afterEach(() => queryClient.clear());

test('has the wallet, the title and the notifications', async () => {
  await show(0);
  expect(screen.getByLabelText('Κάρτες')).toBeTruthy();
  expect(screen.getByRole('header', { name: 'Αρχική' })).toBeTruthy();
  expect(screen.getByLabelText('Ειδοποιήσεις')).toBeTruthy();
  expect(screen.queryByText('0')).toBeNull();
});

test('counts unread alerts, up to 9+', async () => {
  await show(2);
  expect(screen.getByText('2')).toBeTruthy();
  await screen.unmount();
  await show(12);
  expect(screen.getByText('9+')).toBeTruthy();
});
