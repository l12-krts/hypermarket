import { API_URL, api, ApiError, onSignedOut, setToken } from './api';
import { mockFetch, reply } from './testing';

const signedOut = jest.fn();
let fetchMock: ReturnType<typeof mockFetch>;

beforeEach(() => {
  fetchMock = mockFetch();
  signedOut.mockClear();
  onSignedOut(signedOut);
  setToken('abc');
});

test('sends the bearer token', async () => {
  fetchMock.mockResolvedValue(reply([1]));
  expect(await api.get('/cards')).toEqual([1]);
  const [url, init] = fetchMock.mock.calls[0];
  expect(API_URL).toBe('https://api.test');
  expect(url).toBe('https://api.test/api/cards');
  expect(init.headers).toMatchObject({ Authorization: 'Bearer abc' });
});

test.each([[401, 'not signed in'], [403, 'not allowed']])('%i "%s" from the server signs out', async (status, detail) => {
  fetchMock.mockResolvedValue(reply({ detail }, status));
  await expect(api.get('/cards')).rejects.toMatchObject({ status, message: detail });
  expect(signedOut).toHaveBeenCalledTimes(1);
});

test.each([
  [401, '<html>Wi-Fi login</html>'], [403, '<html>'], [511, '<html>'], [403, { detail: 'other' }], [401, { detail: 'login required' }],
])('a %i that is not from HyperMarket does not sign out', async (status, body) => {
  fetchMock.mockResolvedValue(reply(body, status));
  await expect(api.get('/cards')).rejects.toBeInstanceOf(ApiError);
  expect(signedOut).not.toHaveBeenCalled();
});

test('a login page with status 200 is an error, not data', async () => {
  fetchMock.mockResolvedValue(reply('<html>Welcome to our Wi-Fi</html>'));
  await expect(api.get('/cards')).rejects.toBeInstanceOf(ApiError);
  expect(signedOut).not.toHaveBeenCalled();
});

test('no connection is an ApiError with status 0', async () => {
  fetchMock.mockRejectedValue(new TypeError('Network request failed'));
  await expect(api.get('/cards')).rejects.toMatchObject({ status: 0 });
});

test('a late answer to an old token does not sign out the new one', async () => {
  let answer!: (r: Response) => void;
  fetchMock.mockReturnValue(new Promise((r) => { answer = r; }));
  const old = api.get('/cards');
  setToken('new');
  answer(reply({ detail: 'not signed in' }, 401));
  await expect(old).rejects.toBeInstanceOf(ApiError);
  expect(signedOut).not.toHaveBeenCalled();
});

test('gives up after 15 seconds', async () => {
  jest.useFakeTimers();
  fetchMock.mockImplementation((_url, init) => new Promise((_ok, fail) => {
    init.signal!.addEventListener('abort', () => fail(new Error('aborted')));
  }));
  const p = expect(api.get('/cards')).rejects.toMatchObject({ status: 0 });
  jest.advanceTimersByTime(15_000);
  await p;
  jest.useRealTimers();
});
