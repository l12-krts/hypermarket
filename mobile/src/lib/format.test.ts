import { eur, pctOff, shortDate, timeAgo, unitLabel } from './format';

const ago = (seconds: number) => new Date(Date.now() - seconds * 1000).toISOString();

test('prices use the Greek format', () => {
  expect(eur(8.49)).toBe('8,49\u00a0€');
  expect(eur(null)).toBe('–');
  expect(eur(undefined)).toBe('–');
  expect(eur(0.045, 3)).toBe('0,045\u00a0€');
  expect(eur(1234.5)).toBe('1.234,50\u00a0€');
});

test('discount is shown only when the old price was higher', () => {
  expect(pctOff(8.49, 14.15)).toBe(40);
  expect(pctOff(5, 4)).toBeNull();
  expect(pctOff(5, null)).toBeNull();
});

test('time ago reads naturally in both languages', () => {
  expect(timeAgo(ago(5), 'el')).toBe('μόλις τώρα');
  expect(timeAgo(ago(60), 'el')).toBe('πριν από 1 λεπτό');
  expect(timeAgo(ago(3600), 'el')).toBe('πριν από 1 ώρα');
  expect(timeAgo(ago(2 * 3600), 'el')).toBe('πριν από 2 ώρες');
  expect(timeAgo(ago(86400), 'el')).toBe('χθες');
  expect(timeAgo(ago(3 * 86400), 'el')).toBe('πριν από 3 ημέρες');
  expect(timeAgo(ago(86400), 'en')).toBe('yesterday');
  expect(timeAgo(ago(120), 'en')).toBe('2 minutes ago');
  expect(timeAgo(ago(-50), 'en')).toBe('just now');
});

test('short dates keep the day in every timezone', () => {
  expect(shortDate('2026-12-05', 'el')).toBe('5 Δεκ');
  expect(shortDate('2026-05-01', 'en')).toBe('1 May');
});

test('unit names', () => {
  expect(unitLabel('kg', 'el')).toBe('κιλό');
  expect(unitLabel('τεμ', 'en')).toBe('pc');
  expect(unitLabel(null, 'el')).toBe('');
  expect(unitLabel('m2', 'en')).toBe('m2');
});
