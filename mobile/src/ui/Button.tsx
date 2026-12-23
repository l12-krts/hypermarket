import type { ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme/useTheme';
import { Icon, type IconName } from './Icon';
import { Press } from './Pressable';
import { Txt } from './Text';

const useTones = () => {
  const { c } = useTheme();
  return {
    main: [c.accentFill, c.accentFg], plain: [c.card, c.fg], soft: [c.accentSoft, c.accent], ink: ['#141614', '#ffffff'], light: ['rgba(255,255,255,0.18)', '#ffffff'],
  } as const;
};

export function Button({ label, icon, glyph, tone = 'main', disabled, onPress, style }: {
  label: string; icon?: IconName; glyph?: ReactNode; tone?: keyof ReturnType<typeof useTones>; disabled?: boolean; onPress(): void; style?: StyleProp<ViewStyle>;
}) {
  const [bg, fg] = useTones()[tone];
  return (
    <Press disabled={disabled} accessibilityState={{ disabled: !!disabled }} onPress={onPress} style={[styles.button, { backgroundColor: bg, opacity: disabled ? 0.5 : 1 }, style]}>
      {glyph ?? (icon && <Icon name={icon} size={18} color={fg} />)}
      <Txt weight="600" color={fg} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} maxFontSizeMultiplier={1.3} style={styles.label}>{label}</Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  button: { height: 50, borderRadius: 25, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 10 },
  label: { fontSize: 15, lineHeight: 19, flexShrink: 1 },
});
