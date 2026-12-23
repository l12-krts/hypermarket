import { el, en, translate } from './i18n';

test('fills in values', () => {
  expect(translate('el', 'list.items', { n: 3 })).toBe('3 προϊόντα');
  expect(translate('en', 'list.items', { n: 3 })).toBe('3 items');
});

test('both languages have the same keys', () => {
  expect(Object.keys(en).sort()).toEqual(Object.keys(el).sort());
});
