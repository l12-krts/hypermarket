import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View, type PressableProps, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme/useTheme';
import { Icon, type IconName } from './Icon';
import { Press } from './Pressable';
import { Txt } from './Text';

function useReduceTransparency() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    AccessibilityInfo.isReduceTransparencyEnabled().then(setReduced);
    const sub = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}

/** The floating-control surface: Liquid Glass on iOS 26 and later, a bright solid one everywhere else. Never use it for content. */
export function Glass({ interactive, onDark, style, children, ...rest }: ViewProps & { interactive?: boolean; onDark?: boolean }) {
  const { c, dark } = useTheme();
  const reduced = useReduceTransparency();
  if (!reduced && isLiquidGlassAvailable() && isGlassEffectAPIAvailable()) {
    return (
      <GlassView {...rest} style={style} isInteractive={interactive} colorScheme={dark || onDark ? 'dark' : 'light'}>
        {children}
      </GlassView>
    );
  }
  const surface = onDark
    ? { backgroundColor: 'rgba(255,255,255,0.18)', borderColor: 'rgba(255,255,255,0.25)' }
    : { backgroundColor: c.glass, borderColor: c.glassEdge, boxShadow: '0 6px 22px rgba(0,0,0,0.13)' };
  return <View testID="solid" {...rest} style={[{ borderWidth: 1 }, surface, style]}>{children}</View>;
}

export type GlassButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  icon: IconName; label: string; size?: number; badge?: string; onDark?: boolean; color?: string; style?: StyleProp<ViewStyle>;
};

export function GlassButton({ icon, label, size = 46, badge, onDark, color, style, ...rest }: GlassButtonProps) {
  const { c } = useTheme();
  return (
    <Press to={1.1} accessibilityLabel={label} accessibilityValue={badge ? { text: badge } : undefined} {...rest} style={[{ width: size, height: size }, style]}>
      <Glass interactive onDark={onDark} style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}>
        <Icon name={icon} size={Math.round(size * 0.48)} color={color ?? (onDark ? '#ffffff' : c.fg)} />
      </Glass>
      {badge && (
        <View style={[styles.badge, { backgroundColor: c.badge }]}>
          <Txt maxFontSizeMultiplier={1.2} weight="700" color="#ffffff" style={styles.count}>{badge}</Txt>
        </View>
      )}
    </Press>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute', top: -2, right: -2, minWidth: 19, height: 19, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5,
  },
  count: { fontSize: 12, lineHeight: 16, includeFontPadding: false },
});
