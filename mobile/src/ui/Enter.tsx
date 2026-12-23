import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { spring } from '@/theme/motion';

/** Content that rises into place when it arrives, each piece a moment after the one before. */
export function Enter({ i = 0, children, style }: { i?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const rises = !reduced && i < 10;
  const k = useSharedValue(0);
  useEffect(() => {
    k.value = rises ? withDelay(i * 35, withSpring(1, spring(0.45))) : withTiming(1, { duration: 180 });
    // Once, when it arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const anim = useAnimatedStyle(() => ({ opacity: Math.min(1, k.value * 1.4), transform: [{ translateY: rises ? 18 * (1 - k.value) : 0 }] }));
  return <Animated.View style={[style, anim]}>{children}</Animated.View>;
}
