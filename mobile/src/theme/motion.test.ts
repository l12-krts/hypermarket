import { spring } from './motion';

test('springs are described by response and damping, like on iOS', () => {
  expect(spring(0.4).stiffness).toBeCloseTo(246.74, 1);
  expect(spring(0.4).damping).toBeCloseTo(31.42, 1);
  expect(spring(0.4, 0.8).damping).toBeCloseTo(25.13, 1);
});
