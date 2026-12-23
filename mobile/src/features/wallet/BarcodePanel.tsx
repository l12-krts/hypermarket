import { useRef, type ComponentRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { is2D } from '@/lib/barcode';
import { useI18n } from '@/lib/i18n';
import type { Card } from '@/lib/types';
import { Button } from '@/ui/Button';
import { HoldButton } from '@/ui/HoldButton';
import { Txt } from '@/ui/Text';
import { BarcodeView } from './BarcodeView';
import { CARD_RATIO } from './pose';

export type Box = { x: number; y: number; w: number; h: number };
export const barHeight = (format: string) => (is2D(format) ? 170 : 92);

/** The white slip that slides out from under the raised card. */
export function BarcodePanel({ card, raised, cw, top, open, onBright, onDelete }: {
  card: Card; raised: SharedValue<number>; cw: number; top: number; open: boolean; onBright(from: Box): void; onDelete(): void;
}) {
  const { t } = useI18n();
  const code = useRef<ComponentRef<typeof View>>(null);
  const ch = cw / CARD_RATIO;
  const style = useAnimatedStyle(() => {
    const k = raised.value;
    return {
      opacity: Math.min(1, Math.max(0, k * 2.2 - 0.2)),
      transform: [{ translateY: -0.75 * ch * (1 - k) }, { scale: 0.93 + 0.07 * k }],
    };
  });
  const bright = () => code.current?.measureInWindow((x, y, w, h) => onBright({ x, y, w, h }));
  return (
    <Animated.View
      pointerEvents={open ? 'auto' : 'none'}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      style={[styles.panel, { width: cw, top: top + ch * 0.62 + 16 }, style]}
    >
      <Pressable accessibilityHint={t('wallet.bright')} onPress={bright}>
        <View ref={code} collapsable={false}><BarcodeView value={card.number} format={card.format} height={barHeight(card.format)} /></View>
      </Pressable>
      <Txt selectable numberOfLines={1} adjustsFontSizeToFit color="#111111" style={styles.number}>{card.number}</Txt>
      <View style={styles.actions}>
        <Button tone="ink" icon="sun" label={t('wallet.bright')} onPress={bright} style={{ flex: 1, height: 48 }} />
        <HoldButton icon="trash" label={t('wallet.delete')} question={t('wallet.deleteAsk')} onConfirm={onDelete} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: { position: 'absolute', alignSelf: 'center', backgroundColor: '#ffffff', borderRadius: 24, borderCurve: 'continuous', padding: 20, boxShadow: '0 14px 34px -8px rgba(0,0,0,0.25)' },
  number: { textAlign: 'center', fontSize: 17, letterSpacing: 2.2, fontVariant: ['tabular-nums'], marginTop: 8, marginBottom: 14 },
  actions: { flexDirection: 'row', gap: 10 },
});
