import { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Switch, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/useTheme';
import { Txt } from './Text';

/** A setting that is on or off. The whole row can be tapped. */
export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange(v: boolean): void }) {
  const { c } = useTheme();
  const reduced = useReducedMotion();
  const pos = useSharedValue(value ? 1 : 0);
  useEffect(() => { pos.value = reduced ? Number(value) : withSpring(value ? 1 : 0, spring(0.32, 0.85)); }, [value, reduced, pos]);
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(pos.value, [0, 1], [c.lineStrong, c.accentFill]) }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: pos.value * 20 }] }));

  if (Platform.OS === 'ios') {
    return (
      <View style={styles.row}>
        <Txt style={{ flex: 1 }}>{label}</Txt>
        <Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: c.accentFill }} />
      </View>
    );
  }
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value }} onPress={() => onChange(!value)} style={styles.row}>
      <Txt style={{ flex: 1 }}>{label}</Txt>
      <Animated.View style={[styles.track, track]}><Animated.View style={[styles.knob, knob]} /></Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46 },
  track: { width: 52, height: 32, borderRadius: 16, padding: 3 },
  knob: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#ffffff', boxShadow: '0 1px 4px rgba(0,0,0,0.25)' },
});
