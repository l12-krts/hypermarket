import { usePreventZoomTransitionDismissal, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { LinearTransition, ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { BarcodePanel, type Box } from '@/features/wallet/BarcodePanel';
import { BrightCode } from '@/features/wallet/BrightCode';
import { CoverFlow } from '@/features/wallet/CoverFlow';
import { cardWidth, CARD_RATIO } from '@/features/wallet/pose';
import { useI18n } from '@/lib/i18n';
import { useCardMutations, useCards, useChains } from '@/lib/queries';
import type { Card } from '@/lib/types';
import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/useTheme';
import { Empty } from '@/ui/Empty';
import { GlassButton } from '@/ui/Glass';
import { Txt } from '@/ui/Text';
import { toast } from '@/ui/Toast';
import { ScreenBar } from '@/ui/TopBar';
import { useClose, ZoomScreen } from '@/ui/Zoom';

export default function WalletPage() {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  return <ZoomScreen drag={selectedId === null ? 'all' : 'none'}><Wallet selectedId={selectedId} setSelectedId={setSelectedId} /></ZoomScreen>;
}

function Wallet({ selectedId, setSelectedId }: { selectedId: number | null; setSelectedId(id: number | null): void }) {
  const { t } = useI18n();
  const router = useRouter();
  const close = useClose();
  const { data: cards, isError, refetch } = useCards();
  const { map } = useChains();
  const { remove } = useCardMutations();
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [bright, setBright] = useState<Box | null>(null);
  const raised = useSharedValue(0);

  const cw = cardWidth(width);
  const top = height * 0.27;
  const below = top + cw / CARD_RATIO + 24;
  // Only a drag that starts below the cards closes the wallet, never a swipe between them.
  usePreventZoomTransitionDismissal(selectedId === null ? { unstable_dismissalBoundsRect: { minY: below } } : undefined);

  const count = cards?.length ?? 0;
  const card = cards?.[Math.min(index, count - 1)];
  const lower = useCallback(() => setSelectedId(null), [setSelectedId]);

  // A card that was just added comes to the front.
  const known = useRef<number | null>(null);
  useEffect(() => {
    if (!cards) return;
    if (known.current !== null && cards.length > known.current) {
      lower();
      setIndex(cards.length - 1);
    }
    known.current = cards.length;
  }, [cards, lower]);

  // Back lowers the card first.
  useEffect(() => {
    if (selectedId === null) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      lower();
      return true;
    });
    return () => sub.remove();
  }, [selectedId, lower]);

  const pan = usePanGesture({
    enabled: selectedId !== null && !bright,
    activeOffsetY: [-1000, 12],
    failOffsetX: [-30, 30],
    onUpdate: (e) => { raised.value = Math.min(1.08, Math.max(0, 1 - e.translationY / 260)); },
    onDeactivate: (e) => {
      if (e.translationY + e.velocityY * 0.0594 > 110) scheduleOnRN(lower);
      else raised.value = withSpring(1, spring(0.35));
    },
  });

  return (
    <GestureDetector gesture={pan}>
      <View style={{ flex: 1, overflow: 'hidden' }} collapsable={false}>
        {isError && !cards && (
          <View style={{ marginTop: height * 0.25 }}><Empty icon="offline" title={t('common.error')} action={{ label: t('common.retry'), onPress: () => { refetch(); } }} /></View>
        )}
        {cards && card && (
          <BarcodePanel
            card={card}
            raised={raised}
            cw={cw}
            top={top}
            open={selectedId !== null}
            onBright={setBright}
            onDelete={() => {
              lower();
              remove.mutate(card.id, { onError: () => toast(t('common.error'), 'warning') });
              toast(t('wallet.deleted'), 'trash');
            }}
          />
        )}
        {cards && (
          <View style={[styles.stage, { top: count ? top : height * 0.2 }]}>
            <CoverFlow cards={cards} index={index} onIndexChange={setIndex} selectedId={selectedId} raised={raised}
              onSelect={(id) => setSelectedId(selectedId === id ? null : id)} />
          </View>
        )}
        {card && <Caption name={card.label || map[card.chain]?.card || map[card.chain]?.name || t('wallet.card')} cards={cards!} index={index} top={below + 22} raised={raised} />}
        <ScreenBar title={t('wallet.title')} onClose={close} right={<GlassButton icon="plus" label={t('wallet.add')} onPress={() => router.push('/add-card')} />} />
        {bright && card && <BrightCode card={card} from={bright} onClose={() => setBright(null)} />}
      </View>
    </GestureDetector>
  );
}

const GROW = LinearTransition.duration(220).reduceMotion(ReduceMotion.System);

function Caption({ name, cards, index, top, raised }: { name: string; cards: Card[]; index: number; top: number; raised: { value: number } }) {
  const { c } = useTheme();
  const { t } = useI18n();
  const fade = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, 1 - raised.value * 2)) }));
  return (
    <Animated.View style={[styles.caption, { top }, fade]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Txt variant="section" numberOfLines={1} style={{ fontSize: 22, lineHeight: 28 }}>{name}</Txt>
      <Txt variant="sub" style={{ fontSize: 15 }}>{t('wallet.tapToShow')}</Txt>
      {cards.length > 1 && (
        <View style={styles.dots}>
          {cards.map((x, i) => (
            <Animated.View key={x.id} layout={GROW} style={[styles.dot, { backgroundColor: i === index ? c.fg : c.lineStrong, width: i === index ? 20 : 7 }]} />
          ))}
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stage: { position: 'absolute', left: 0, right: 0 },
  caption: { position: 'absolute', left: 20, right: 20, alignItems: 'center', gap: 4 },
  dots: { flexDirection: 'row', gap: 7, marginTop: 16 },
  dot: { height: 7, borderRadius: 4 },
});
