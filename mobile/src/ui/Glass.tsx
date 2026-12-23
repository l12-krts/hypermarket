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

/** The floating-control surface: Liquid Glass on iOS 26 and later, solid everywhere else. Never use it for content. */
export function Glass({ interactive, style, children, ...rest }: ViewProps & { interactive?: boolean }) {
  const { c, dark } = useTheme();
  const reduced = useReduceTransparency();
  if (!reduced && isLiquidGlassAvailable() && isGlassEffectAPIAvailable()) {
    return (
      <GlassView {...rest} style={style} isInteractive={interactive} colorScheme={dark ? 'dark' : 'light'}>
        {children}
      </GlassView>
    );
  }
  return (
    <View
      testID="solid"
      {...rest}
      style={[{ backgroundColor: c.card, borderWidth: StyleSheet.hairlineWidth, borderColor: c.lineStrong }, style]}
    >
      {children}
    </View>
  );
}

export type GlassButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  icon: IconName; label: string; size?: number; badge?: string; style?: StyleProp<ViewStyle>;
};

export function GlassButton({ icon, label, size = 44, badge, style, ...rest }: GlassButtonProps) {
  const { c } = useTheme();
  return (
    <Press accessibilityLabel={label} accessibilityValue={badge ? { text: badge } : undefined} {...rest} style={[{ width: size, height: size }, style]}>
      <Glass interactive style={[styles.circle, { borderRadius: size / 2 }]}>
        <Icon name={icon} size={Math.round(size * 0.46)} />
      </Glass>
      {badge && (
        <View style={[styles.badge, { backgroundColor: c.danger, borderColor: c.bg }]}>
          <Txt maxFontSizeMultiplier={1.2} weight="700" color="#ffffff" style={styles.count}>{badge}</Txt>
        </View>
      )}
    </Press>
  );
}

const styles = StyleSheet.create({
  circle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 10, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3,
  },
  count: { fontSize: 11, lineHeight: 14 },
});
