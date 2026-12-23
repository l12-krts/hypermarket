import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { PRESS } from '@/theme/motion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** A button that gives way the moment it is touched and springs back. */
export function Press({ style, onPressIn, onPressOut, ...rest }: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const pressed = useSharedValue(0);
  const anim = useAnimatedStyle(() => (reduced
    ? { opacity: 1 - pressed.value * 0.3 }
    : { transform: [{ scale: 1 - pressed.value * 0.03 }] }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      onPressIn={(e) => {
        pressed.value = withTiming(1, { duration: 80 });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        pressed.value = withSpring(0, PRESS);
        onPressOut?.(e);
      }}
      style={[style, anim]}
    />
  );
}
