import { useState } from 'react';
import { StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { eur } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { useSaveWatch, type WatchChange } from '@/lib/queries';
import type { WatchItem } from '@/lib/types';
import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/useTheme';
import { StoreLine } from '@/ui/Chain';
import { Icon } from '@/ui/Icon';
import { Press } from '@/ui/Pressable';
import { Price } from '@/ui/Price';
import { ProductImage } from '@/ui/ProductImage';
import { Group, Row } from '@/ui/Rows';
import { Txt } from '@/ui/Text';
import { Toggle } from '@/ui/Toggle';
import { openProduct } from '../product/Product';
import { parseTarget } from './parse';

const asText = (v: number | null) => (v === null ? '' : v.toFixed(2).replace('.', ','));

/** One product you follow, and what to be told about. Swipe it left to stop. */
export function WatchCard({ item: w, onRemove }: { item: WatchItem; onRemove(): void }) {
  const { c } = useTheme();
  const { t } = useI18n();
  const { width } = useWindowDimensions();
  const save = useSaveWatch();
  const [target, setTarget] = useState(asText(w.target_price));
  const p = w.product;
  const change = (part: Partial<WatchChange>) =>
    save.mutate({ product_id: p.id, target_price: w.target_price, notify_sale: w.notify_sale, notify_points: w.notify_points, ...part });
  const saveTarget = () => {
    const value = parseTarget(target);
    setTarget(asText(value));
    if (value !== w.target_price) change({ target_price: value });
  };

  const x = useSharedValue(0);
  const swipe = usePanGesture({
    activeOffsetX: [-14, 1000],
    failOffsetY: [-10, 10],
    onUpdate: (e) => { x.value = Math.min(0, e.translationX); },
    onDeactivate: (e) => {
      if (x.value + e.velocityX * 0.0594 < -0.4 * width) x.value = withSpring(-width, { ...spring(0.3), velocity: e.velocityX }, () => scheduleOnRN(onRemove));
      else x.value = withSpring(0, spring(0.35));
    },
  });
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }], opacity: 1 + (x.value / width) * 0.6 }));

  return (
    <GestureDetector gesture={swipe}>
      <Animated.View style={slide}>
        <Group>
          <Row
            first
            onPress={() => openProduct(p.id)}
            left={<ProductImage src={p.image} size={52} />}
            title={p.name}
            sub={p.best_chain && <StoreLine chain={p.best_chain} />}
            right={<Price value={p.best_price} size="ml" sale={p.on_offer} />}
          />
          <View style={[styles.controls, { borderTopColor: c.line }]}>
            <Toggle label={t('watch.sale')} value={w.notify_sale} onChange={(notify_sale) => change({ notify_sale })} />
            <Toggle label={t('watch.points')} value={w.notify_points} onChange={(notify_points) => change({ notify_points })} />
            <View style={styles.target}>
              <Txt style={{ flex: 1 }}>{t('watch.target')}</Txt>
              <TextInput
                value={target}
                onChangeText={setTarget}
                onBlur={saveTarget}
                placeholder={eur(p.best_price)}
                placeholderTextColor={c.muted}
                keyboardType="decimal-pad"
                returnKeyType="done"
                accessibilityLabel={t('watch.target')}
                style={[styles.input, { backgroundColor: c.card2, color: c.fg }]}
              />
            </View>
            <Press accessibilityLabel={`${t('watch.remove')}: ${p.name}`} onPress={onRemove} style={styles.remove}>
              <Icon name="trash" size={18} color={c.muted} />
              <Txt variant="sub" weight="600">{t('watch.remove')}</Txt>
            </Press>
          </View>
        </Group>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  controls: { borderTopWidth: 1, paddingHorizontal: 14, paddingTop: 6, paddingBottom: 4 },
  target: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50 },
  input: { width: 104, height: 42, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 0, textAlign: 'right', fontSize: 16, fontVariant: ['tabular-nums'], outlineWidth: 0 },
  remove: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 8, minHeight: 44 },
});
