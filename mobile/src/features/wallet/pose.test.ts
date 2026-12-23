import { cardPose, cardWidth, rubber, snapTarget } from './pose';

const p = (i: number, pos: number, sel = 0, reduced = false) => cardPose(i, pos, sel, 300, reduced);

test('card width follows the screen, up to 310', () => {
  expect(cardWidth(375)).toBe(297);
  expect(cardWidth(430)).toBe(310);
});

test('the centre card is flat and its neighbours turn away', () => {
  expect(p(2, 2)).toMatchObject({ x: 0, rotateY: 0, scale: 1, opacity: 1, shade: 0 });
  expect(p(3, 2).rotateY).toBe(-62);
  expect(p(1, 2).rotateY).toBe(62);
  expect(p(3, 2).x).toBeCloseTo(-p(1, 2).x);
  expect(p(4, 2).x).toBeGreaterThan(p(3, 2).x);
  expect(p(3, 2).scale).toBeCloseTo(1000 / 1160, 3);
  expect(p(3, 2).zIndex).toBeLessThan(p(2, 2).zIndex);
  expect(p(2.0001, 2).x).toBeCloseTo(0, 0); // no jump at the centre
});

test('Reduce Motion gives a flat row', () => {
  expect(p(3, 2, 0, true)).toMatchObject({ rotateY: 0, scale: 1, x: 314 });
});

test('a selected card rises and the others leave', () => {
  expect(p(2, 2, 1).y).toBeLessThan(0);
  expect(p(3, 2, 1).opacity).toBe(0);
});

test('a release lands on a card, one further at most', () => {
  expect(snapTarget(1.4, 0, 6)).toBe(1);
  expect(snapTarget(1.4, 8, 6)).toBe(2);
  expect(snapTarget(1.4, 500, 6)).toBe(2);
  expect(snapTarget(5.4, 50, 6)).toBe(5);
  expect(snapTarget(3, 0, 0)).toBe(0);
});

test('pulls back past either end', () => {
  expect(rubber(-1, 6)).toBeCloseTo(-0.35);
  expect(rubber(6, 6)).toBeCloseTo(5.35);
});
