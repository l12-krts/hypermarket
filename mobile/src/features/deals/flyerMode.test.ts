import { flyerMode } from './flyerMode';

test('picks the best way to show a flyer', () => {
  const f = { pages: [] as string[], embed_url: null, cover: null };
  expect(flyerMode({ ...f, pages: ['1', '2'], embed_url: 'https://x' })).toBe('pages');
  expect(flyerMode({ ...f, pages: ['1'], embed_url: 'https://x' })).toBe('web');
  expect(flyerMode({ ...f, embed_url: 'http://x', cover: 'c' })).toBe('cover');
  expect(flyerMode(f)).toBe('none');
});
