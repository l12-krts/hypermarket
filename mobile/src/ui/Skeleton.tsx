import { useEffect } from 'react';
import { View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useTheme } from '@/theme/useTheme';
import { Group } from './Rows';

/** A grey shape where content is about to appear. */
export function Skeleton({ width = '100%', height, radius = 12, style }: { width?: DimensionValue; height?: DimensionValue; radius?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const pulse = useSharedValue(1);
  useEffect(() => { pulse.value = withRepeat(withTiming(0.45, { duration: 750 }), -1, true); }, [pulse]);
  const anim = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return <Animated.View style={[{ width, height, borderRadius: radius, backgroundColor: c.card2 }, style, anim]} />;
}

export function RowsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <Group>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 68, paddingHorizontal: 14 }}>
          <Skeleton width={44} height={44} radius={14} />
          <View style={{ flex: 1, gap: 8 }}><Skeleton width="75%" height={13} /><Skeleton width="40%" height={11} /></View>
          <Skeleton width={52} height={18} />
        </View>
      ))}
    </Group>
  );
}
