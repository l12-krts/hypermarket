import { Text, type StyleProp, type TextStyle } from 'react-native';
import { eur } from '@/lib/format';
import { useTheme } from '@/theme/useTheme';

const SIZES = { sm: 14, md: 17, lg: 22, xl: 34 };

export function Price({ value, size = 'md', sale, color, style }: {
  value: number | null | undefined; size?: keyof typeof SIZES; sale?: boolean; color?: string; style?: StyleProp<TextStyle>;
}) {
  const { c } = useTheme();
  const px = SIZES[size];
  return (
    <Text
      maxFontSizeMultiplier={1.4}
      style={[{
        fontFamily: 'Allo-Bold', fontSize: px, lineHeight: px * 1.2, letterSpacing: px * -0.02,
        fontVariant: ['tabular-nums'], color: color ?? (sale ? c.accent : c.fg),
      }, style]}
    >
      {eur(value)}
    </Text>
  );
}
