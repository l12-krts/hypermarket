import { parseTarget, productIdFromUrl } from './parse';

test.each([['6,50', 6.5], ['6.50', 6.5], [' 6 € ', 6], ['', null], ['abc', null], ['0', null], ['-3', null]])('price %p', (text, value) => {
  expect(parseTarget(text)).toBe(value);
});
test('finds the product', () => {
  expect(productIdFromUrl('/product/12')).toBe(12);
  expect(productIdFromUrl('/watchlist')).toBeNull();
  expect(productIdFromUrl(null)).toBeNull();
});
