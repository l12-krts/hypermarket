/** Test helpers. */
export function reply(body: unknown, status = 200): Response {
  const json = typeof body !== 'string';
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: '',
    headers: new Headers({ 'content-type': json ? 'application/json' : 'text/html' }),
    text: async () => (json ? JSON.stringify(body) : body),
  } as Response;
}

export const mockFetch = () => {
  const f = jest.fn<Promise<Response>, [string, RequestInit]>();
  global.fetch = f as unknown as typeof fetch;
  return f;
};
