/** The floating tab bar for Android: a glass pill, and a search circle that grows into the search field. */
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { BackHandler, Keyboard, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedKeyboard, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '@/lib/i18n';
import { useLists } from '@/lib/queries';
import { setQuery, useQueryText } from '@/lib/searchQuery';
import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/useTheme';
import { Glass, GlassButton } from './Glass';
import { Icon, type IconName } from './Icon';
import { shrunk } from './Screen';
import { Txt } from './Text';

const TABS = [
  { name: 'index', icon: 'home', label: 'tab.home' },
  { name: 'deals', icon: 'deals', label: 'tab.deals' },
  { name: 'list', icon: 'list', label: 'tab.list' },
] as const;
const H = 62;
const GAP = 10;

export function AppTabs() {
  const { c } = useTheme();
  return (
    <Tabs
      tabBar={(p: BottomTabBarProps) => <TabBar {...p} />}
      screenOptions={{ headerShown: false, animation: 'fade', sceneStyle: { backgroundColor: c.bg } }}
    >
      {TABS.map((t) => <Tabs.Screen key={t.name} name={t.name} />)}
      <Tabs.Screen name="search" />
    </Tabs>
  );
}

const clamp = (v: number, a = 0, b = 1) => {
  'worklet';
  return Math.min(b, Math.max(a, v));
};
const mix = (a: number, b: number, k: number) => {
  'worklet';
  return a + (b - a) * k;
};

function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { c } = useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const reduced = useReducedMotion();
  const { bottom } = useSafeAreaInsets();
  const W = useWindowDimensions().width - 32;
  const full = W - H - GAP;
  const tw = full / 3;
  const todo = useLists().data?.[0]?.items.filter((i) => !i.checked).length ?? 0;

  const current = state.routes[state.index].name;
  const searching = current === 'search';
  const [home, setHome] = useState('index'); // the tab that search opened over
  if (!searching && home !== current) setHome(current);
  const at = Math.max(0, TABS.findIndex((x) => x.name === (searching ? home : current)));

  const search = useSharedValue(searching ? 1 : 0);
  const spot = useSharedValue(at);
  useEffect(() => {
    const go = (to: number, r: number, z: number) => (reduced ? to : withSpring(to, spring(r, z)));
    search.value = go(searching ? 1 : 0, 0.42, 0.9);
    if (!searching) spot.value = go(at, 0.38, 0.88);
    shrunk.value = go(0, 0.4, 1);
    if (!searching) Keyboard.dismiss();
  }, [searching, at, reduced, search, spot]);

  // Back from search returns to the tab it opened over.
  useEffect(() => {
    if (!searching) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      navigateToTab(state.routes.find((r) => r.name === home)!.key);
      return true;
    });
    return () => sub.remove();
  }, [searching, home, navigateToTab, state.routes]);

  const keyboard = useAnimatedKeyboard({ isStatusBarTranslucentAndroid: true, isNavigationBarTranslucentAndroid: true });
  const base = Math.max(bottom, 6) + 10;
  const lift = useAnimatedStyle(() => ({ transform: [{ translateY: -Math.max(0, keyboard.height.value - base + 10) }] }));

  const pill = useAnimatedStyle(() => {
    const k = clamp(Math.max(shrunk.value, search.value));
    return { width: mix(full, H, k) };
  });
  const row = useAnimatedStyle(() => {
    const k = clamp(Math.max(shrunk.value, search.value));
    return { transform: [{ translateX: (-at * tw + (H - tw) / 2) * k }] };
  });
  const blob = useAnimatedStyle(() => ({
    opacity: 1 - clamp(Math.max(shrunk.value, search.value)),
    transform: [{ translateX: spot.value * tw + 4 }],
  }));

  const press = (name: string) => {
    const route = state.routes.find((r) => r.name === name)!;
    if (current === name && shrunk.value > 0.5) {
      shrunk.value = withSpring(0, spring(0.4));
      return;
    }
    const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (current !== name && !e.defaultPrevented) navigateToTab(route.key);
  };

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <LinearGradient pointerEvents="none" colors={[`${c.bg}00`, c.bg]} locations={[0, 0.88]} style={[styles.fade, { height: base + H + 28 }]} />
      <Animated.View style={[styles.bar, { bottom: base, width: W }, lift]} pointerEvents="box-none">
        <Animated.View style={[styles.pill, pill]}>
          <Glass style={[StyleSheet.absoluteFill, { borderRadius: H / 2 }]} />
          <View style={styles.clip}>
            <Animated.View accessibilityRole="tablist" style={[styles.tabs, { width: full }, row]}>
              <Animated.View style={[styles.blob, { width: tw - 8, backgroundColor: c.line }, blob]} />
              {TABS.map((tab, i) => (
                <Tab key={tab.name} icon={tab.icon} label={t(tab.label)} width={tw} on={i === at} selected={i === at && !searching}
                  badge={tab.name === 'list' ? todo : 0} search={search} onPress={() => press(tab.name)} />
              ))}
            </Animated.View>
          </View>
        </Animated.View>
        <Search progress={search} full={full} on={searching} onOpen={() => press('search')} onScan={() => router.push('/scan')} />
      </Animated.View>
    </View>
  );
}

function Tab({ icon, label, width, on, selected, badge, search, onPress }: {
  icon: IconName; label: string; width: number; on: boolean; selected: boolean; badge: number; search: SharedValue<number>; onPress(): void;
}) {
  const { c } = useTheme();
  const hide = useAnimatedStyle(() => {
    const k = clamp(Math.max(shrunk.value, search.value));
    return { opacity: on ? 1 : clamp(1 - k * 1.7) };
  });
  const text = useAnimatedStyle(() => ({ opacity: clamp(1 - clamp(Math.max(shrunk.value, search.value)) * 1.7) }));
  const glyph = useAnimatedStyle(() => ({ transform: [{ translateY: clamp(Math.max(shrunk.value, search.value)) * 8 }] }));
  const color = on ? c.accent : c.fg;
  return (
    <Animated.View style={[{ width }, hide]}>
      <Pressable accessibilityRole="tab" accessibilityLabel={badge ? `${label}, ${badge}` : label} accessibilityState={{ selected }} onPress={onPress} style={styles.tab}>
        <Animated.View style={glyph}>
          <Icon name={icon} size={25} color={color} />
          {badge > 0 && (
            <View style={[styles.badge, { backgroundColor: c.accentFill }]}>
              <Txt weight="700" color={c.accentFg} maxFontSizeMultiplier={1.1} style={styles.count}>{badge > 99 ? '99+' : badge}</Txt>
            </View>
          )}
        </Animated.View>
        <Animated.View style={text}>
          <Txt weight="600" color={color} numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.label}>{label}</Txt>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

function Search({ progress, full, on, onOpen, onScan }: { progress: SharedValue<number>; full: number; on: boolean; onOpen(): void; onScan(): void }) {
  const { c } = useTheme();
  const { t } = useI18n();
  const text = useQueryText();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const box = useAnimatedStyle(() => ({ width: mix(H, full, progress.value) }));
  const field = useAnimatedStyle(() => ({ opacity: clamp(progress.value * 2 - 1) }));
  const scan = useAnimatedStyle(() => ({
    opacity: clamp(progress.value),
    transform: [{ translateY: (1 - progress.value) * 40 }, { scale: mix(0.6, 1, clamp(progress.value, 0, 1.2)) }],
  }));
  return (
    <>
      <Animated.View style={[styles.search, box]}>
        <Glass style={[StyleSheet.absoluteFill, { borderRadius: H / 2 }, focused && { borderColor: c.accent, borderWidth: 2 }]} />
        <Pressable
          accessibilityRole={on ? 'button' : 'tab'}
          accessibilityLabel={t('tab.search')}
          onPress={() => (on ? input.current?.focus() : onOpen())}
          style={StyleSheet.absoluteFill}
        >
          <View style={styles.magnifier}><Icon name="search" size={26} /></View>
        </Pressable>
        <Animated.View style={[styles.field, field]} pointerEvents={on ? 'box-none' : 'none'}>
          <TextInput
            ref={input}
            editable={on}
            value={text}
            onChangeText={setQuery}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={t('home.search')}
            placeholderTextColor={c.muted}
            accessibilityLabel={t('tab.search')}
            returnKeyType="search"
            autoCorrect={false}
            numberOfLines={1}
            style={[styles.input, { color: c.fg }]}
          />
          {!!text && (
            <Pressable accessibilityRole="button" accessibilityLabel={t('search.clear')} onPress={() => setQuery('')} style={styles.clear}>
              <Icon name="close" size={20} color={c.muted} />
            </Pressable>
          )}
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.scan, scan]} pointerEvents={on ? 'box-none' : 'none'}>
        <GlassButton icon="scan" size={54} color={c.accent} label={t('home.scan')} onPress={onScan} />
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, top: 0 },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, opacity: 0.9 },
  bar: { position: 'absolute', left: 16, height: H },
  pill: { position: 'absolute', left: 0, top: 0, height: H },
  clip: { flex: 1, borderRadius: H / 2, overflow: 'hidden' },
  tabs: { height: H, flexDirection: 'row' },
  blob: { position: 'absolute', left: 0, top: 4, height: H - 8, borderRadius: (H - 8) / 2 },
  tab: { height: H, alignItems: 'center', justifyContent: 'center', gap: 1 },
  label: { fontSize: 11, lineHeight: 15 },
  badge: { position: 'absolute', top: -5, left: 15, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
  count: { fontSize: 11, lineHeight: 14, includeFontPadding: false },
  search: { position: 'absolute', right: 0, top: 0, height: H },
  magnifier: { position: 'absolute', left: 18, top: 18 },
  field: { position: 'absolute', left: 54, right: 8, top: 0, bottom: 0, flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, height: H, fontSize: 17, padding: 0, outlineWidth: 0 },
  clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  scan: { position: 'absolute', right: 0, bottom: H + 12 },
});
