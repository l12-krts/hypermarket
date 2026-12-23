import { shouldPersist } from './cache';

test('what opens offline is saved, searches are not', () => {
  for (const key of [['cards'], ['lists'], ['watchlist'], ['offers', null, null], ['chains'], ['notifications'], ['me']]) {
    expect(shouldPersist(key)).toBe(true);
  }
  expect(shouldPersist(['search', 'γάλα'])).toBe(false);
  expect(shouldPersist(['optimize', 1, ''])).toBe(false);
});
