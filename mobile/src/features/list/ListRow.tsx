import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedProps, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { eur } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import type { ListItem } from '@/lib/types';
import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/useTheme';
import { useChainName } from '@/ui/Chain';
import { Icon } from '@/ui/Icon';
import { Press } from '@/ui/Pressable';
import { ProductImage } from '@/ui/ProductImage';
import { Txt } from '@/ui/Text';
import { openProduct } from '../product/Product';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const TICK = 23;

function Tick({ on }: { on: boolean }) {
  const { c } = useTheme();
  const k = useSharedValue(on ? 1 : 0);
  useEffect(() => { k.value = withTiming(on ? 1 : 0, { duration: 200 }); }, [on, k]);
  const fill = useAnimatedStyle(() => ({ opacity: k.value, transform: [{ scale: 0.6 + 0.4 * k.value }] }));
  const draw = useAnimatedProps(() => ({ strokeDashoffset: TICK * (1 - k.value) }));
  return (
    <View style={[styles.ring, { borderColor: on ? c.accentFill : c.subtle }]}>
      <Animated.View style={[styles.fill, { backgroundColor: c.accentFill }, fill]} />
      <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
        <AnimatedPath d="M4 12l5 5L20 6" stroke={c.accentFg} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={[TICK, TICK]} animatedProps={draw} />
      </Svg>
    </View>
  );
}

export function ListRow({ item, first, onCheck, onQty, onDelete }: {
  item: ListItem; first: boolean; onCheck(on: boolean): void; onQty(n: number): void; onDelete(): void;
}) {
  const { c } = useTheme();
  const { t } = useI18n();
  const name = useChainName();
  const { width } = useWindowDimensions();
  const x = useSharedValue(0);
  const from = useSharedValue(0);
  const dim = useSharedValue(item.checked ? 0.45 : 1);
  useEffect(() => { dim.value = withTiming(item.checked ? 0.45 : 1, { duration: 200 }); }, [item.checked, dim]);

  const swipe = usePanGesture({
    activeOffsetX: [-12, 12],
    failOffsetY: [-10, 10],
    onActivate: () => { from.value = x.value; },
    onUpdate: (e) => {
      const v = from.value + e.translationX;
      x.value = v > 0 ? v * 0.15 : v;
    },
    onDeactivate: (e) => {
      if (x.value + e.velocityX * 0.0594 < -0.4 * width) {
        x.value = withSpring(-width, { ...spring(0.3), velocity: e.velocityX }, () => scheduleOnRN(onDelete));
      } else {
        x.value = withSpring(0, { ...spring(0.35), velocity: e.velocityX });
      }
    },
  });
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const red = useAnimatedStyle(() => ({ opacity: x.value < -1 ? 1 : 0 }));
  const faded = useAnimatedStyle(() => ({ opacity: dim.value }));
  const p = item.product;

  const check = () => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    onCheck(!item.checked);
  };
  return (
    <View style={{ overflow: 'hidden', backgroundColor: c.card }}>
      <Animated.View style={[styles.delete, red]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Txt weight="600" color="#ffffff">{t('list.delete')}</Txt>
      </Animated.View>
      <GestureDetector gesture={swipe}>
        <Animated.View style={[styles.row, { backgroundColor: c.card }, slide]}>
          {!first && <View style={[styles.line, { backgroundColor: c.line }]} />}
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: item.checked }}
            accessibilityLabel={item.text}
            accessibilityActions={[{ name: 'delete', label: t('list.delete') }]}
            onAccessibilityAction={onDelete}
            onPress={check}
            style={styles.check}
          >
            <Tick on={item.checked} />
          </Pressable>
          <Animated.View style={[styles.body, faded]}>
            <Pressable accessibilityRole={p ? 'button' : 'text'} disabled={!p} onPress={() => openProduct(p!.id)} style={styles.body}>
              {p && <ProductImage src={p.image} size={44} />}
              <View style={{ flex: 1, gap: 2 }}>
                <Txt weight="500" numberOfLines={2} style={[{ lineHeight: 20 }, item.checked && { textDecorationLine: 'line-through' }]}>{item.text}</Txt>
                {p?.best_price != null && <Txt variant="sub" numberOfLines={1}>{eur(p.best_price)}, {name(p.best_chain)}</Txt>}
              </View>
            </Pressable>
          </Animated.View>
          {!item.checked && (
            <View style={[styles.qty, { backgroundColor: c.card2 }]}>
              <Press to={0.85} hitSlop={{ top: 4, bottom: 4, left: 6 }} accessibilityLabel={t('list.less', { name: item.text })} onPress={() => onQty(item.qty - 1)} style={styles.step}><Icon name="minus" size={16} weight="semibold" /></Press>
              <Txt weight="600" maxFontSizeMultiplier={1.2} style={styles.count}>{item.qty}</Txt>
              <Press to={0.85} hitSlop={{ top: 4, bottom: 4, right: 6 }} accessibilityLabel={t('list.more', { name: item.text })} onPress={() => onQty(item.qty + 1)} style={styles.step}><Icon name="plus" size={16} weight="semibold" /></Press>
            </View>
          )}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 64, paddingVertical: 10, paddingLeft: 6, paddingRight: 14 },
  line: { position: 'absolute', top: 0, left: 54, right: 0, height: StyleSheet.hairlineWidth * 2 },
  delete: { ...StyleSheet.absoluteFill, backgroundColor: '#d92d20', alignItems: 'flex-end', justifyContent: 'center', paddingRight: 24 },
  check: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  ring: { width: 27, height: 27, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  fill: { position: 'absolute', width: 27, height: 27, borderRadius: 14 },
  body: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  qty: { flexDirection: 'row', alignItems: 'center', borderRadius: 20 },
  step: { width: 34, height: 40, alignItems: 'center', justifyContent: 'center' },
  count: { fontSize: 15, lineHeight: 19, minWidth: 18, textAlign: 'center', fontVariant: ['tabular-nums'] },
});
