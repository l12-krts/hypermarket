import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { is2D } from '@/lib/barcode';
import { useI18n } from '@/lib/i18n';
import type { Card } from '@/lib/types';
import { useMaxBrightness } from '@/lib/useMaxBrightness';
import { spring } from '@/theme/motion';
import { Icon } from '@/ui/Icon';
import { Txt } from '@/ui/Text';
import { BarcodeView } from './BarcodeView';
import type { Box } from './BarcodePanel';

/** The barcode on a white screen at full brightness. It travels there from the panel and turns on its side. */
export function BrightCode({ card, from, onClose }: { card: Card; from: Box; onClose(): void }) {
  const { t } = useI18n();
  const { width: W, height: H } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const square = is2D(card.format);
  const w = square ? W * 0.72 : H * 0.7;
  const h = square ? w : Math.min(W * 0.46, 190);
  const [leaving, setLeaving] = useState(false);
  const k = useSharedValue(reduced ? 1 : 0);
  useMaxBrightness(!leaving);
  useEffect(() => { k.value = withSpring(1, spring(0.5)); }, [k]);

  const close = useCallback(() => {
    setLeaving(true);
    if (reduced) return onClose();
    k.value = withSpring(0, spring(0.42), () => scheduleOnRN(onClose));
  }, [k, onClose, reduced]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => sub.remove();
  }, [close]);

  const page = useAnimatedStyle(() => ({ backgroundColor: `rgba(255,255,255,${Math.min(1, Math.max(0, k.value * 1.7))})` }));
  const code = useAnimatedStyle(() => {
    const mix = (a: number, b: number) => a + (b - a) * k.value;
    return {
      transform: [
        { translateX: mix(from.x + from.w / 2 - W / 2, 0) }, { translateY: mix(from.y + from.h / 2 - H / 2, 0) },
        { rotate: `${square ? 0 : 90 * k.value}deg` }, { scaleX: mix((square ? from.h : from.w) / w, 1) }, { scaleY: mix(from.h / h, 1) },
      ],
    };
  });
  const words = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, k.value * 3 - 2)) }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, page]} accessibilityViewIsModal>
      <Pressable accessibilityLabel={t('wallet.brightHint')} accessibilityRole="button" onPress={close} style={StyleSheet.absoluteFill}>
        <View style={styles.middle}>
          <Animated.View style={[{ width: w, height: h }, code]}><BarcodeView value={card.number} format={card.format} height={h} /></Animated.View>
        </View>
        <Animated.View style={[styles.sun, { top: top + 8 }, words]}>
          <Icon name="sun" size={20} color="#ffffff" />
          <Txt weight="600" color="#ffffff" style={{ fontSize: 15 }}>{t('wallet.brightOn')}</Txt>
        </Animated.View>
        <Animated.View style={[styles.hint, { bottom: bottom + 28 }, words]}><Txt color="#5e655e" style={{ fontSize: 15 }}>{t('wallet.brightHint')}</Txt></Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sun: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, borderRadius: 20, paddingHorizontal: 16, backgroundColor: '#141614' },
  hint: { position: 'absolute', alignSelf: 'center' },
});
