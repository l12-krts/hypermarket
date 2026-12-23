import * as Brightness from 'expo-brightness';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

const TAG = 'barcode';

/** Turns the screen all the way up and keeps it on, then puts everything back. */
export function useMaxBrightness(on: boolean) {
  useEffect(() => {
    if (!on || Platform.OS === 'web') return;
    let before: number | null = null;
    let ended = false;
    const restore = () => {
      if (Platform.OS === 'android') Brightness.restoreSystemBrightnessAsync().catch(() => {});
      else if (before !== null) Brightness.setBrightnessAsync(before).catch(() => {});
    };
    const raise = async () => {
      before ??= await Brightness.getBrightnessAsync();
      if (!ended) await Brightness.setBrightnessAsync(1);
    };
    raise().catch(() => {});
    activateKeepAwakeAsync(TAG).catch(() => {});
    // iPhone keeps the brightness an app sets, so hand it back when leaving the app too.
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') raise().catch(() => {}); else restore(); });
    return () => {
      ended = true;
      sub.remove();
      restore();
      deactivateKeepAwake(TAG).catch(() => {});
    };
  }, [on]);
}
