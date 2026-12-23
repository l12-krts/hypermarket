import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { queryClient } from './cache';
import { useAddToList, useCardMutations, usePatchItem } from './queries';
import { mockFetch, reply } from './testing';
import type { ShoppingList } from './types';

const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
const item = (id: number, checked = false) => ({ id, text: `i${id}`, qty: 1, checked, product: null });
const list = (...items: ShoppingList['items']): ShoppingList => ({ id: 1, name: 'L', items });
const cached = () => queryClient.getQueryData<ShoppingList[]>(['lists'])![0];

let fetchMock: ReturnType<typeof mockFetch>;
beforeEach(() => {
  fetchMock = mockFetch();
  queryClient.clear();
  queryClient.setQueryData(['lists'], [list(item(1), item(2))]);
});
afterEach(() => onlineManager.setOnline(true));
// Finished changes are normally forgotten after 5 minutes; that timer would keep the test process open.
queryClient.setDefaultOptions({ ...queryClient.getDefaultOptions(), mutations: { gcTime: Infinity } });

test('a tick shows at once and is undone when the server refuses', async () => {
  let answer!: (r: Response) => void;
  fetchMock.mockReturnValueOnce(new Promise((r) => { answer = r; }));
  const { result } = await renderHook(() => usePatchItem(1), { wrapper });
  await act(async () => result.current.mutate({ id: 1, body: { checked: true } }));
  expect(cached().items[0].checked).toBe(true);
  fetchMock.mockResolvedValue(reply('<html>', 500));
  await act(async () => answer(reply({ detail: 'x' }, 500)));
  await waitFor(() => expect(cached().items[0].checked).toBe(false));
});

test('ticks made offline wait, then arrive in order', async () => {
  onlineManager.setOnline(false);
  const { result } = await renderHook(() => usePatchItem(1), { wrapper });
  await act(async () => {
    result.current.mutate({ id: 1, body: { checked: true } });
    result.current.mutate({ id: 2, body: { checked: true } });
  });
  expect(fetchMock).not.toHaveBeenCalled();
  expect(cached().items.map((i) => i.checked)).toEqual([true, true]);
  fetchMock
    .mockResolvedValueOnce(reply(list(item(2), item(1, true))))
    .mockResolvedValueOnce(reply(list(item(1, true), item(2, true))));
  await act(async () => onlineManager.setOnline(true));
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
    'https://api.test/api/lists/1/items/1', 'https://api.test/api/lists/1/items/2',
  ]);
  expect(cached().items.every((i) => i.checked)).toBe(true);
});

test('an added item shows before the server answers', async () => {
  let answer!: (r: Response) => void;
  fetchMock.mockReturnValueOnce(new Promise((r) => { answer = r; }));
  const { result } = await renderHook(() => useAddToList(), { wrapper });
  await act(async () => result.current.mutate({ text: 'ψωμί' }));
  expect(cached().items.map((i) => i.text)).toEqual(['i1', 'i2', 'ψωμί']);
  await act(async () => answer(reply(list(item(1), item(2), { ...item(3), text: 'ψωμί' }))));
  await waitFor(() => expect(cached().items.at(-1)!.id).toBe(3));
});

test('a card that could not be deleted comes back', async () => {
  queryClient.setQueryData(['cards'], [{ id: 1 }, { id: 2 }]);
  fetchMock.mockResolvedValue(reply({ detail: 'x' }, 500));
  const { result } = await renderHook(() => useCardMutations(), { wrapper });
  await act(async () => result.current.remove.mutateAsync(2).catch(() => {}));
  expect(queryClient.getQueryData(['cards'])).toEqual([{ id: 1 }, { id: 2 }]);
});
