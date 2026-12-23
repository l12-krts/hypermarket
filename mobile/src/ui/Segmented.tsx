import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/useTheme';
import { Txt } from './Text';

/** Two or three choices with a thumb that slides to the chosen one. */
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange(v: NoInfer<T>): void }) {
  const { c } = useTheme();
  const reduced = useReducedMotion();
  const at = Math.max(0, options.findIndex((o) => o.value === value));
  const [width, setWidth] = useState(0);
  const pos = useSharedValue(at);
  useEffect(() => { pos.value = reduced ? at : withSpring(at, spring(0.36, 0.9)); }, [at, reduced, pos]);
  const part = (width - 6) / options.length;
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: pos.value * part }] }));
  return (
    <View accessibilityRole="tablist" style={[styles.box, { backgroundColor: c.card2 }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && <Animated.View style={[styles.thumb, { width: part, backgroundColor: c.thumb }, thumb]} />}
      {options.map((o) => (
        <Pressable
          key={o.value}
          accessibilityRole="tab"
          accessibilityState={{ selected: o.value === value }}
          onPress={() => onChange(o.value)}
          hitSlop={{ top: 3, bottom: 3 }}
          style={styles.option}
        >
          <Txt weight="600" numberOfLines={1} maxFontSizeMultiplier={1.3} color={o.value === value ? c.fg : c.muted} style={styles.label}>{o.label}</Txt>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', borderRadius: 18, padding: 3, marginBottom: 14 },
  thumb: { position: 'absolute', left: 3, top: 3, bottom: 3, borderRadius: 15, boxShadow: '0 2px 8px rgba(0,0,0,0.12)' },
  option: { flex: 1, height: 38, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  label: { fontSize: 15, lineHeight: 19 },
});
