import { dealShort, type DealInfo } from './dealText';

const deal = (d: Partial<DealInfo>): DealInfo => ({ deal_type: null, deal_text: null, price: 1, old_price: null, points: null, ...d });

test('discounts become a percentage', () => {
  expect(dealShort(deal({ deal_type: 'percent', price: 7.5, old_price: 10, deal_text: 'Έκπτωση' }), 'el')).toBe('-25%');
});
test('points name what you spend and what you get', () => {
  expect(dealShort(deal({ deal_type: 'spend_get', points: 67, deal_text: 'Με αγορές 6,5€' }), 'el')).toBe('6.5€ → 67 πόντοι');
  expect(dealShort(deal({ deal_type: 'points', points: 80 }), 'en')).toBe('+80 pts');
});
test('other deals keep the words of the shop', () => {
  expect(dealShort(deal({ deal_type: 'multibuy', deal_text: '1+1', price: 5, old_price: 10 }), 'el')).toBe('1+1');
  expect(dealShort(deal({}), 'el')).toBe('');
});
