import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { MOVE } from '@/theme/motion';

/** Opens downwards to the height of its content. */
export function Expand({ open, children }: { open: boolean; children: ReactNode }) {
  const reduced = useReducedMotion();
  const [height, setHeight] = useState(0);
  const k = useSharedValue(open ? 1 : 0);
  useEffect(() => { k.value = reduced ? Number(open) : withSpring(open ? 1 : 0, MOVE); }, [open, reduced, k]);
  const style = useAnimatedStyle(() => ({ height: Math.max(0, k.value * height) }));
  return (
    <Animated.View style={[styles.clip, style]} accessibilityElementsHidden={!open} importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}>
      <View style={styles.inner} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>{children}</View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({ clip: { overflow: 'hidden' }, inner: { position: 'absolute', top: 0, left: 0, right: 0 } });
