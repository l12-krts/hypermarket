import { addRecent } from './recent';

test('newest first, each once, at most eight', () => {
  expect(addRecent(['γάλα', 'φέτα'], ' Φέτα ')).toEqual(['Φέτα', 'γάλα']);
  expect(addRecent(['γάλα'], 'x')).toEqual(['γάλα']);
  expect(addRecent(Array.from({ length: 8 }, (_, i) => `q${i}`), 'νέο')).toHaveLength(8);
});
