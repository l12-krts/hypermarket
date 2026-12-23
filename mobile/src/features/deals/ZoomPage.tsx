import { Image } from 'expo-image';
import { useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { MOVE } from '@/theme/motion';

/** One flyer page. Pinch or double-tap to read the small print. */
export function ZoomPage({ src, height, zoomed, onZoom, label }: { src: string; height: number; zoomed: boolean; onZoom(on: boolean): void; label: string }) {
  const { width } = useWindowDimensions();
  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const from = useSharedValue({ scale: 1, x: 0, y: 0 });

  const rest = () => {
    'worklet';
    const limit = (size: number, v: number) => Math.min((size * (scale.value - 1)) / 2, Math.max((-size * (scale.value - 1)) / 2, v));
    if (scale.value < 1.05) {
      scale.value = withSpring(1, MOVE);
      x.value = withSpring(0, MOVE);
      y.value = withSpring(0, MOVE);
      scheduleOnRN(onZoom, false);
    } else {
      x.value = withSpring(limit(width, x.value), MOVE);
      y.value = withSpring(limit(height, y.value), MOVE);
      scheduleOnRN(onZoom, true);
    }
  };
  const pinch = usePinchGesture({
    onActivate: () => { from.value = { scale: scale.value, x: x.value, y: y.value }; },
    onUpdate: (e) => {
      const next = Math.min(4, Math.max(0.9, from.value.scale * e.scale));
      const k = next / from.value.scale; // keep the point between the fingers still
      const fx = e.focalX - width / 2;
      const fy = e.focalY - height / 2;
      scale.value = next;
      x.value = from.value.x * k + fx * (1 - k);
      y.value = from.value.y * k + fy * (1 - k);
    },
    onDeactivate: rest,
  });
  const pan = usePanGesture({
    enabled: zoomed,
    onActivate: () => { from.value = { scale: scale.value, x: x.value, y: y.value }; },
    onUpdate: (e) => {
      x.value = from.value.x + e.translationX;
      y.value = from.value.y + e.translationY;
    },
    onDeactivate: rest,
  });
  const tap = useTapGesture({
    numberOfTaps: 2,
    onActivate: (e) => {
      const into = scale.value < 1.05;
      scale.value = withSpring(into ? 2.4 : 1, MOVE);
      x.value = withSpring(into ? (width / 2 - e.x) * 1.4 : 0, MOVE);
      y.value = withSpring(into ? (height / 2 - e.y) * 1.4 : 0, MOVE);
      scheduleOnRN(onZoom, into);
    },
  });
  const gesture = useSimultaneousGestures(pinch, pan, tap);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }] }));
  return (
    <GestureDetector gesture={gesture}>
      <View style={{ width, height, overflow: 'hidden' }} collapsable={false}>
        <Animated.View style={[{ width, height, paddingHorizontal: 8 }, style]}>
          <Image source={src} style={{ flex: 1 }} contentFit="contain" transition={180} accessibilityLabel={label} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}
