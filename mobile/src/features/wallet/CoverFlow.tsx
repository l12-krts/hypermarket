import * as Haptics from 'expo-haptics';
import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useI18n } from '@/lib/i18n';
import { useChains } from '@/lib/queries';
import type { Card } from '@/lib/types';
import { SNAP, spring } from '@/theme/motion';
import { Empty } from '@/ui/Empty';
import { Press } from '@/ui/Pressable';
import { CardFace } from './CardFace';
import { CARD_RATIO, cardPose, cardWidth, PERSPECTIVE, rubber, snapTarget } from './pose';

/** How far a finger moves before it counts as a drag. */
const SLOP = 10;

export type CoverFlowProps = {
  cards: Card[];
  index: number;
  onIndexChange(index: number): void;
  selectedId: number | null;
  onSelect(id: number): void;
  /** 0 to 1 while the centre card rises. Pass one in to move other things with it. */
  raised?: SharedValue<number>;
};

export function CoverFlow({ cards, index, onIndexChange, selectedId, onSelect, raised }: CoverFlowProps) {
  const { t } = useI18n();
  const { map } = useChains();
  const reduced = useReducedMotion();
  const cw = cardWidth(useWindowDimensions().width);
  const count = cards.length;
  const last = Math.max(0, count - 1);
  const step = 0.62 * cw; // how far the finger moves per card

  const pos = useSharedValue(Math.min(index, last));
  const own = useSharedValue(selectedId === null ? 0 : 1);
  const selected = raised ?? own;
  const grabbed = useSharedValue(0);
  const touchedX = useSharedValue(0);
  const dragging = useSharedValue(false);
  /** The card the row itself last reported, to tell its own changes from the parent's. */
  const reported = useRef(index);

  /** Where the parent sent the row. It passes the cards on the way without reporting them. */
  const sent = useSharedValue(-1);

  const goTo = (i: number) => { pos.value = withSpring(i, SNAP); };
  const follow = (i: number) => {
    reported.current = i;
    sent.value = i;
    goTo(i);
  };
  const report = (i: number) => {
    if (i === reported.current) return;
    reported.current = i;
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    onIndexChange(i);
  };

  useAnimatedReaction(
    () => Math.min(last, Math.max(0, Math.round(pos.value))),
    (now, before) => {
      if (sent.value === now) sent.value = -1;
      else if (sent.value === -1 && before !== null && now !== before) scheduleOnRN(report, now);
    },
  );
  // Follow the parent: a new card was added, or the last one is gone.
  useEffect(() => {
    if (index > last) {
      follow(last);
      onIndexChange(last);
    } else if (index !== reported.current) {
      follow(index);
    }
  });
  useEffect(() => {
    selected.value = withSpring(selectedId === null ? 0 : 1, spring(selectedId === null ? 0.38 : 0.46));
  }, [selectedId, selected]);

  const pan = usePanGesture({
    enabled: selectedId === null && count > 1,
    activeOffsetX: [-SLOP, SLOP],
    failOffsetY: [-14, 14],
    // Touching the row stops it where it is; a finger that then does nothing lets it settle.
    onBegin: (e) => {
      cancelAnimation(pos);
      touchedX.value = e.absoluteX;
      if (sent.value === -1) return;
      sent.value = -1;
      scheduleOnRN(report, Math.min(last, Math.max(0, Math.round(pos.value))));
    },
    onActivate: (e) => {
      dragging.value = true;
      // Android counts movement from here on, and a quick swipe is already well on its way: count from the touch,
      // leaving out only the few points it takes to notice a drag.
      touchedX.value += Math.min(SLOP, Math.max(-SLOP, e.absoluteX - touchedX.value));
      grabbed.value = pos.value;
    },
    onUpdate: (e) => { pos.value = rubber(grabbed.value - (e.absoluteX - touchedX.value) / step, count); },
    onDeactivate: (e) => {
      const v = -e.velocityX / step;
      const at = rubber(grabbed.value - (e.absoluteX - touchedX.value) / step, count);
      pos.value = withSpring(snapTarget(at, v, count), { ...SNAP, velocity: v });
    },
    onFinalize: () => {
      if (!dragging.value) pos.value = withSpring(snapTarget(pos.value, 0, count), SNAP);
      dragging.value = false;
    },
  });

  if (!count) return <Empty icon="wallet" title={t('wallet.empty')} hint={t('wallet.emptyHint')} />;

  const at = Math.min(index, last);
  const nameOf = (c: Card) => c.label || map[c.chain]?.name || t('wallet.card');
  const height = cw / CARD_RATIO;
  return (
    <GestureDetector gesture={pan}>
      <View
        style={{ height, alignItems: 'center' }}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={t('wallet.title')}
        accessibilityHint={t('wallet.tapToShow')}
        accessibilityValue={{ text: t('wallet.position', { name: nameOf(cards[at]), n: at + 1, total: count }) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }, { name: 'activate' }]}
        onAccessibilityAction={({ nativeEvent: { actionName } }) => {
          if (actionName === 'increment') goTo(Math.min(last, at + 1));
          else if (actionName === 'decrement') goTo(Math.max(0, at - 1));
          else onSelect(cards[at].id);
        }}
      >
        {cards.map((card, i) => (
          <FlowCard
            key={card.id}
            card={card}
            i={i}
            cw={cw}
            pos={pos}
            selected={selected}
            reduced={reduced}
            inert={selectedId !== null && i !== at}
            onPress={() => (i === at ? onSelect(card.id) : goTo(i))}
          />
        ))}
      </View>
    </GestureDetector>
  );
}

function FlowCard({ card, i, cw, pos, selected, reduced, inert, onPress }: {
  card: Card; i: number; cw: number; pos: SharedValue<number>; selected: SharedValue<number>;
  reduced: boolean; inert: boolean; onPress(): void;
}) {
  const style = useAnimatedStyle(() => {
    const p = cardPose(i, pos.value, selected.value, cw, reduced);
    return {
      opacity: p.opacity,
      zIndex: p.zIndex,
      transform: [
        { perspective: PERSPECTIVE }, { translateX: p.x }, { translateY: p.y }, { scale: p.scale }, { rotateY: `${p.rotateY}deg` },
      ],
    };
  });
  const shade = useAnimatedStyle(() => ({ opacity: cardPose(i, pos.value, selected.value, cw, reduced).shade }));
  return (
    <Animated.View style={[styles.card, style]} pointerEvents={inert ? 'none' : 'auto'}>
      <Press to={0.98} testID={`card-${card.id}`} onPress={onPress}>
        <CardFace chain={card.chain} label={card.label} number={card.number} width={cw} />
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.shade, { borderRadius: (14 * cw) / 340 }, shade]} />
      </Press>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { position: 'absolute', top: 0, borderRadius: 14, boxShadow: '0 18px 36px -10px rgba(0,0,0,0.35), 0 2px 6px rgba(0,0,0,0.2)' },
  shade: { backgroundColor: '#000000' },
});
