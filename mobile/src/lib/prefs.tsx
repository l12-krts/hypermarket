/** Language and appearance. Saved on the phone and loaded before the first screen shows. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Appearance, Platform } from 'react-native';
import type { Lang } from './format';

export type ThemeChoice = 'auto' | 'light' | 'dark';
type Saved = { lang: Lang; theme: ThemeChoice };
type Prefs = Saved & { setLang(l: Lang): void; setTheme(t: ThemeChoice): void };

const KEY = 'hm.prefs';
const DEFAULTS: Saved = { lang: 'el', theme: 'auto' };
const Ctx = createContext<Prefs>({ ...DEFAULTS, setLang() {}, setTheme() {} });

/** Makes system parts (tab bar, sheets, keyboard) follow the choice too. */
function applyTheme(theme: ThemeChoice) {
  if (Platform.OS !== 'web') Appearance.setColorScheme(theme);
}

function parse(raw: string | null): Saved {
  try {
    const p = JSON.parse(raw ?? '{}');
    return {
      lang: p.lang === 'en' ? 'en' : 'el',
      theme: p.theme === 'light' || p.theme === 'dark' ? p.theme : 'auto',
    };
  } catch {
    return DEFAULTS;
  }
}

/** The language, for code that runs without a screen. */
export const savedLang = async (): Promise<Lang> => parse(await AsyncStorage.getItem(KEY).catch(() => null)).lang;

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Saved | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY).catch(() => null).then((raw) => {
      const p = parse(raw);
      if (p.theme !== 'auto') applyTheme(p.theme);
      setSaved(p);
    });
  }, []);

  const value = useMemo(() => {
    if (!saved) return null;
    const save = (next: Saved) => {
      setSaved(next);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
    };
    return {
      ...saved,
      setLang: (lang: Lang) => save({ ...saved, lang }),
      setTheme: (theme: ThemeChoice) => {
        applyTheme(theme);
        save({ ...saved, theme });
      },
    };
  }, [saved]);

  return value && <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const usePrefs = () => useContext(Ctx);
