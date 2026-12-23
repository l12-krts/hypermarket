import { render, screen } from '@testing-library/react-native';
import * as GlassEffect from 'expo-glass-effect';
import { AccessibilityInfo, Text } from 'react-native';
import { Glass } from './Glass';

jest.mock('expo-glass-effect', () => {
  const { View } = require('react-native');
  return {
    GlassView: (p: object) => <View testID="glass" {...p} />,
    isLiquidGlassAvailable: jest.fn(() => true),
    isGlassEffectAPIAvailable: jest.fn(() => true),
  };
});
const reduceTransparency = jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled');
beforeEach(() => reduceTransparency.mockResolvedValue(false));

const show = () => render(<Glass><Text>x</Text></Glass>);

test('real glass where the phone has it', async () => {
  await show();
  expect(screen.getByTestId('glass')).toBeTruthy();
});

test('a solid surface where it does not', async () => {
  jest.mocked(GlassEffect.isGlassEffectAPIAvailable).mockReturnValueOnce(false);
  await show();
  expect(screen.queryByTestId('glass')).toBeNull();
  expect(screen.getByText('x')).toBeTruthy();
});

test('a solid surface with Reduce Transparency', async () => {
  reduceTransparency.mockResolvedValue(true);
  await show();
  expect(await screen.findByTestId('solid')).toBeTruthy();
  expect(screen.queryByTestId('glass')).toBeNull();
});
