import { StyleSheet, Text, type TextProps } from 'react-native';
import { useTheme } from '@/theme/useTheme';

const styles = StyleSheet.create({
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.4 },
  section: { fontSize: 21, lineHeight: 26, fontWeight: '700', letterSpacing: -0.4 },
  body: { fontSize: 16, lineHeight: 21 },
  sub: { fontSize: 14, lineHeight: 19 },
  caption: { fontSize: 13, lineHeight: 17 },
});

export type TxtProps = TextProps & { variant?: keyof typeof styles; color?: string; weight?: '400' | '500' | '600' | '700' };

export function Txt({ variant = 'body', color, weight, style, ...rest }: TxtProps) {
  const { c } = useTheme();
  const tone = color ?? (variant === 'sub' || variant === 'caption' ? c.muted : c.fg);
  return <Text {...rest} style={[styles[variant], { color: tone }, weight && { fontWeight: weight }, style]} />;
}
