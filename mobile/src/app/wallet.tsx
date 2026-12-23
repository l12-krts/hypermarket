import { usePreventZoomTransitionDismissal, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { cardWidth, CARD_RATIO } from '@/features/wallet/pose';
import { CoverFlow } from '@/features/wallet/CoverFlow';
import { useI18n } from '@/lib/i18n';
import { useCards, useChains } from '@/lib/queries';
import { useTheme } from '@/theme/useTheme';
import { Txt } from '@/ui/Text';
import { ScreenBar } from '@/ui/TopBar';

export default function Wallet() {
  const { t } = useI18n();
  const { c } = useTheme();
  const router = useRouter();
  const { data: cards } = useCards();
  const { map } = useChains();
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const top = height * 0.27;
  const below = top + cardWidth(width) / CARD_RATIO + 24;
  // Only a drag that starts below the cards closes the wallet, never a swipe between them.
  usePreventZoomTransitionDismissal({ unstable_dismissalBoundsRect: { minY: below } });

  const card = cards?.[Math.min(index, cards.length - 1)];
  return (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      {cards && (
        <View style={[styles.stage, { top: cards.length ? top : height * 0.2 }]}>
          <CoverFlow
            cards={cards}
            index={index}
            onIndexChange={setIndex}
            selectedId={selectedId}
            onSelect={(id) => setSelectedId(selectedId === id ? null : id)}
          />
        </View>
      )}
      {card && selectedId === null && (
        <View style={[styles.caption, { top: below + 22 }]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Txt variant="section">{card.label || map[card.chain]?.name || t('wallet.card')}</Txt>
          <Txt variant="sub">{t('wallet.tapToShow')}</Txt>
          {cards.length > 1 && (
            <View style={styles.dots}>
              {cards.map((x, i) => <View key={x.id} style={[styles.dot, { backgroundColor: i === index ? c.fg : c.lineStrong }]} />)}
            </View>
          )}
        </View>
      )}
      <ScreenBar title={t('wallet.title')} onClose={() => router.back()} />
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { position: 'absolute', left: 0, right: 0 },
  caption: { position: 'absolute', left: 24, right: 24, alignItems: 'center', gap: 4 },
  dots: { flexDirection: 'row', gap: 6, marginTop: 14 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
