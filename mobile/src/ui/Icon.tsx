import { SymbolView, type SymbolViewProps, type SymbolWeight } from 'expo-symbols';
import { Platform } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme/useTheme';

type SF = Extract<SymbolViewProps['name'], string>;

/** SF Symbols on iPhone; elsewhere the prototype's own 24 × 24 line drawings, which sit exactly in the middle. */
const ICONS = {
  home: ['house', 'M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z'],
  deals: ['tag', 'M20 12l1.5 3-2.8 1.7-.4 3.3-3.3-.3L12 22l-3-2.3-3.3.3-.4-3.3L2.5 15 4 12 2.5 9l2.8-1.7.4-3.3L9 4.3 12 2l3 2.3 3.3-.3.4 3.3L21.5 9zM9 15l6-6M9.500 9.500h.01M14.500 14.500h.01'],
  list: ['checklist', 'M10 6h11M10 12h11M10 18h11M3 6l1.500 1.500L7 4.500M3 12l1.500 1.500L7 10.500M3 18l1.500 1.500L7 16.500'],
  search: ['magnifyingglass', 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.300-4.300'],
  wallet: ['creditcard', 'M3 9V7a3 3 0 0 1 3-3h12a2 2 0 0 1 2 2v2M3 8v10a3 3 0 0 0 3 3h13a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2H4M17 14.500h.01'],
  bell: ['bell', 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.300 21a2 2 0 0 0 3.400 0'],
  close: ['xmark', 'M18 6 6 18M6 6l12 12'],
  plus: ['plus', 'M12 5v14M5 12h14'],
  minus: ['minus', 'M5 12h14'],
  check: ['checkmark', 'M20 6 9 17l-5-5'],
  back: ['chevron.left', 'M15 18l-6-6 6-6'],
  next: ['chevron.right', 'M9 18l6-6-6-6'],
  down: ['chevron.down', 'M6 9l6 6 6-6'],
  sun: ['sun.max', 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2 12h2M20 12h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400'],
  trash: ['trash', 'M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6M10 11v6M14 11v6'],
  scan: ['barcode.viewfinder', 'M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M8 7v10M12 7v10M16 7v10'],
  clock: ['clock', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2'],
  warning: ['exclamationmark.triangle', 'M12 9v4M12 17h.01M10.300 3.900 1.800 18a2 2 0 0 0 1.700 3h17a2 2 0 0 0 1.700-3L13.700 3.900a2 2 0 0 0-3.400 0z'],
  offline: ['wifi.slash', 'M12 20h.01M8.500 16.400a5 5 0 0 1 7 0M5 12.900a10 10 0 0 1 5.200-2.700M19 12.900a10 10 0 0 0-2-1.500M2 8.800a15 15 0 0 1 4.200-2.600M22 8.800a15 15 0 0 0-11.300-3.700M2 2l20 20'],
  torch: ['flashlight.on.fill', 'M13 2 4 14h7l-1 8 9-12h-7z'],
  keyboard: ['keyboard', 'M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8'],
  open: ['arrow.up.right', 'M7 17 17 7M8 7h9v9'],
  bag: ['basket', 'M6 7h12l1 14H5zM9 10V7a3 3 0 0 1 6 0v3'],
} satisfies Record<string, [SF, string]>;

export type IconName = keyof typeof ICONS;

const STROKE: Partial<Record<SymbolWeight, number>> = { regular: 1.8, medium: 2, semibold: 2.4, bold: 2.8 };

export function Icon({ name, size = 22, color, weight = 'medium' }: { name: IconName; size?: number; color?: string; weight?: SymbolWeight }) {
  const { c } = useTheme();
  const tint = color ?? c.fg;
  const [sf, path] = ICONS[name];
  if (Platform.OS === 'ios') {
    return <SymbolView name={sf} size={size} tintColor={tint} weight={weight} resizeMode="scaleAspectFit" style={{ width: size, height: size }} />;
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={path} stroke={tint} strokeWidth={STROKE[weight] ?? 2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
