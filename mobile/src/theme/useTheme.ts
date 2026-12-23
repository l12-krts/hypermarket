import { useColorScheme } from 'react-native';
import { usePrefs } from '@/lib/prefs';
import { palettes, type Palette } from './tokens';

export function useTheme(): { c: Palette; dark: boolean } {
  const { theme } = usePrefs();
  const system = useColorScheme();
  const dark = theme === 'auto' ? system === 'dark' : theme === 'dark';
  return { c: dark ? palettes.dark : palettes.light, dark };
}
