import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { offerAlerts } from '@/lib/alerts';
import { useI18n } from '@/lib/i18n';
import { useWatchlist, useWatchToggle } from '@/lib/queries';
import type { Product } from '@/lib/types';
import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/useTheme';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/Icon';

/** The bell swings when you start watching. */
export function WatchButton({ product }: { product: Product }) {
  const { c } = useTheme();
  const { t } = useI18n();
  const { add, remove } = useWatchToggle();
  const item = useWatchlist().data?.find((w) => w.product.id === product.id);
  const turn = useSharedValue(0);
  const swing = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));
  const toggle = () => {
    if (item) return remove.mutate(item.id);
    turn.value = withSequence(withTiming(16, { duration: 110 }), withTiming(-11, { duration: 130 }), withSpring(0, spring(0.35, 0.5)));
    add.mutate(product);
    offerAlerts().catch(() => {});
  };
  return (
    <Button
      style={{ flex: 1 }}
      tone={item ? 'soft' : 'plain'}
      label={t(item ? 'product.watching' : 'product.watch')}
      glyph={<Animated.View style={swing}><Icon name="bell" size={20} color={item ? c.accent : c.fg} /></Animated.View>}
      onPress={toggle}
    />
  );
}
