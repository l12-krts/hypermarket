import { render, screen, userEvent } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import type { Card } from '@/lib/types';
import { CoverFlow, type CoverFlowProps } from './CoverFlow';

jest.mock('@/lib/queries', () => ({ useChains: () => ({ list: [], map: { ab: { key: 'ab', name: 'ΑΒ' }, lidl: { key: 'lidl', name: 'Lidl' } } }) }));

const card = (id: number, chain: string): Card => ({ id, chain, number: `520000000${id}`, format: 'code128', label: null, position: id });
const cards = [card(1, 'ab'), card(2, 'lidl'), card(3, 'other')];
const props = { cards, index: 0, onIndexChange: jest.fn(), selectedId: null, onSelect: jest.fn() };
const Row = (p: CoverFlowProps) => <GestureHandlerRootView><CoverFlow {...p} /></GestureHandlerRootView>;
beforeEach(() => jest.clearAllMocks());

test('moves to the last card when the one on screen is deleted', async () => {
  await render(<Row {...props} index={2} />);
  expect(props.onIndexChange).not.toHaveBeenCalled();
  await screen.rerender(<Row {...props} index={2} cards={cards.slice(0, 2)} />);
  expect(props.onIndexChange).toHaveBeenCalledWith(1);
});

test('is one adjustable control that says which card is in front', async () => {
  await render(<Row {...props} index={1} />);
  const flow = screen.getByRole('adjustable');
  expect(flow).toHaveAccessibilityValue({ text: 'Lidl, 2 από 3' });
});

test('opens the centre card, not a side one', async () => {
  await render(<Row {...props} />);
  await userEvent.press(screen.getByTestId('card-2', { includeHiddenElements: true }));
  expect(props.onSelect).not.toHaveBeenCalled();
  await userEvent.press(screen.getByTestId('card-1', { includeHiddenElements: true }));
  expect(props.onSelect).toHaveBeenCalledWith(1);
});

test('no cards shows how to start', async () => {
  await render(<Row {...props} cards={[]} />);
  expect(screen.getByText('Βάλε τις κάρτες σου εδώ')).toBeTruthy();
});
