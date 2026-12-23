import { chartPath, lowestByDay, nearest } from './chart';

const history = {
  ab: [{ day: '2026-01-01', price: 5 }, { day: '2026-01-05', price: 3 }],
  lidl: [{ day: '2026-01-03', price: 4 }],
};

test('follows the cheapest shop, and a price holds until it changes', () => {
  expect(lowestByDay(history)).toEqual([
    { day: '2026-01-01', price: 5, chain: 'ab' },
    { day: '2026-01-03', price: 4, chain: 'lidl' },
    { day: '2026-01-05', price: 3, chain: 'ab' },
  ]);
  expect(lowestByDay({})).toEqual([]);
});

test('spaces days by date and puts dearer higher', () => {
  const { xs, ys } = chartPath([...lowestByDay(history).slice(0, 2), { day: '2026-01-09', price: 3, chain: 'ab' }], 108, 100, 4);
  expect(xs).toEqual([4, 29, 104]);
  expect(ys[0]).toBeLessThan(ys[1]);
  expect(nearest(xs, 60)).toBe(1);
});

test('one steady price is a level line', () => {
  const { ys } = chartPath([{ day: '2026-01-01', price: 2, chain: 'ab' }, { day: '2026-01-02', price: 2, chain: 'ab' }], 100, 80);
  expect(ys).toEqual([40, 40]);
});
