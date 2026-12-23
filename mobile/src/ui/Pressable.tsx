import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { PRESS } from '@/theme/motion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** The size while touched. Round floating buttons grow, everything else gives way. */
  to?: number;
};

/** A button that answers the moment it is touched and springs back. */
export function Press({ style, to = 0.96, onPressIn, onPressOut, ...rest }: PressProps) {
  const reduced = useReducedMotion();
  const pressed = useSharedValue(0);
  const anim = useAnimatedStyle(() => (reduced
    ? { opacity: 1 - pressed.value * 0.3 }
    : { transform: [{ scale: 1 + pressed.value * (to - 1) }] }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      onPressIn={(e) => {
        pressed.value = withSpring(1, PRESS);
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
