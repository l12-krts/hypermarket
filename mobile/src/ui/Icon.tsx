import { SymbolView, type SymbolViewProps, type SymbolWeight } from 'expo-symbols';
import { useTheme } from '@/theme/useTheme';

type Name = Extract<SymbolViewProps['name'], object>;
type Both = { ios: NonNullable<Name['ios']>; md: NonNullable<Name['android']> };

/** SF Symbols on iPhone, Material Symbols elsewhere. */
const ICONS = {
  wallet: { ios: 'creditcard', md: 'wallet' },
  bell: { ios: 'bell', md: 'notifications' },
  close: { ios: 'xmark', md: 'close' },
  back: { ios: 'chevron.left', md: 'arrow_back' },
  plus: { ios: 'plus', md: 'add' },
  check: { ios: 'checkmark', md: 'check' },
  warning: { ios: 'exclamationmark.triangle', md: 'warning' },
  offline: { ios: 'wifi.slash', md: 'wifi_off' },
  list: { ios: 'checklist', md: 'checklist' },
} satisfies Record<string, Both>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20, color, weight = 'medium' }: { name: IconName; size?: number; color?: string; weight?: SymbolWeight }) {
  const { c } = useTheme();
  const { ios, md } = ICONS[name];
  return (
    <SymbolView
      name={{ ios, android: md, web: md }}
      size={size}
      tintColor={color ?? c.fg}
      weight={weight}
      resizeMode="scaleAspectFit"
      style={{ width: size, height: size }}
    />
  );
}
