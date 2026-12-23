/**
 * A page that grows out of the thing you tapped, and shrinks back into it.
 * iOS 18 and later has this built in; elsewhere it is drawn here, with the prototype's springs.
 */
import { Link, useFocusEffect, useRouter, type Href } from 'expo-router';
import { cloneElement, createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ComponentRef, type ReactElement, type ReactNode } from 'react';
import { BackHandler, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { makeMutable, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/useTheme';

export const canZoom = Platform.OS === 'ios' && Number.parseInt(String(Platform.Version), 10) >= 18;

type Origin = { id: string; x: number; y: number; w: number; h: number; radius: number; ghost: ReactNode };
let next: Origin | null = null;

/** 0 to 1 while a page covers the tabs, which step back behind it. */
export const behind = makeMutable(0);
/** The button that is now a page, so it isn't drawn twice. */
const lifted = makeMutable('');

export function useStepBack() {
  const reduced = useReducedMotion();
  return useAnimatedStyle(() => ({
    opacity: 1 - 0.45 * behind.value,
    transform: [{ scale: reduced ? 1 : 1 - 0.06 * behind.value }],
  }));
}

/** Wraps one button. `ghost` is what fades away as the page grows; the button itself by default. */
export function ZoomLink({ href, radius, ghost, children }: {
  href: Href; radius: number; ghost?: ReactNode; children: ReactElement<{ onPress?: () => void }>;
}) {
  const id = useId();
  const router = useRouter();
  const box = useRef<ComponentRef<typeof View>>(null);
  const hide = useAnimatedStyle(() => ({ opacity: lifted.value === id ? 0 : 1 }));
  if (canZoom) return <Link href={href} asChild><Link.AppleZoom>{children}</Link.AppleZoom></Link>;

  const open = () => {
    if (!box.current) return router.push(href);
    box.current.measureInWindow((x, y, w, h) => {
      next = { id, x, y, w, h, radius, ghost: ghost ?? cloneElement(children, { onPress: undefined }) };
      router.push(href);
    });
  };
  return (
    <Animated.View style={hide}>
      <View ref={box} collapsable={false}>{cloneElement(children, { onPress: open })}</View>
    </Animated.View>
  );
}

const Close = createContext<(() => void) | null>(null);
/** Closes the page with its transition. */
export function useClose() {
  const router = useRouter();
  const shrink = useContext(Close);
  return shrink ?? (() => router.back());
}

type Drag = 'all' | 'bar' | 'none';

/** A full-screen page. `drag` says where a pull down closes it. */
export function ZoomScreen({ children, drag = 'bar', background }: { children: ReactNode; drag?: Drag; background?: string }) {
  const { c } = useTheme();
  const backgroundColor = background ?? c.bg;
  if (canZoom) return <View style={{ flex: 1, backgroundColor }}>{children}</View>;
  return <Grow drag={drag} backgroundColor={backgroundColor}>{children}</Grow>;
}

function Grow({ children, drag, backgroundColor }: { children: ReactNode; drag: Drag; backgroundColor: string }) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const { width: w, height: h } = useWindowDimensions();
  const [from] = useState(() => {
    const o = next;
    next = null;
    return o;
  });
  const start = from ?? { x: 0, y: h * 0.08, w, h, radius: 0, id: '', ghost: null };
  const still = reduced || !from;
  const ratio = start.h / start.w;
  const sx = start.x + start.w / 2;
  const sy = start.y + start.h / 2;

  const x = useSharedValue(still ? w / 2 : sx);
  const y = useSharedValue(still ? h / 2 : sy);
  const scale = useSharedValue(still ? 1 : start.w / w);
  const crop = useSharedValue(still ? 1 : 0); // 0: the button's shape, 1: the whole page
  const fade = useSharedValue(still ? 0 : 1);
  const leaving = useRef(false);

  const settle = useCallback((vx = 0, vy = 0) => {
    'worklet';
    x.value = withSpring(w / 2, { ...spring(0.34), velocity: vx });
    y.value = withSpring(h / 2, { ...spring(0.5), velocity: vy });
    scale.value = withSpring(1, spring(0.46));
    crop.value = withSpring(1, spring(0.46));
  }, [x, y, scale, crop, w, h]);

  useEffect(() => {
    fade.value = withTiming(1, { duration: 200 });
    if (still) {
      behind.value = withTiming(reduced ? 0 : 1, { duration: 200 });
    } else {
      lifted.value = start.id;
      settle();
    }
    return () => {
      behind.value = 0;
      lifted.value = '';
    };
    // Only when the page appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const gone = useCallback(() => (router.canGoBack() ? router.back() : router.replace('/')), [router]);
  const shrink = (vx = 0, vy = 0) => {
    if (leaving.current) return;
    leaving.current = true;
    if (still) {
      behind.value = withTiming(0, { duration: 180 });
      fade.value = withTiming(0, { duration: 180 }, () => scheduleOnRN(gone));
      return;
    }
    x.value = withSpring(sx, { ...spring(0.46), velocity: vx });
    y.value = withSpring(sy, { ...spring(0.34), velocity: vy });
    crop.value = withSpring(0, spring(0.4));
    scale.value = withSpring(start.w / w, spring(0.42), () => {
      lifted.value = '';
      scheduleOnRN(gone);
    });
  };
  const close = () => shrink();

  const latest = useRef(close);
  latest.current = close;
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      latest.current();
      return true;
    });
    return () => sub.remove();
  }, []));

  const pan = usePanGesture({
    enabled: drag !== 'none' && !still,
    activeOffsetY: [-1000, 12],
    failOffsetX: [-14, 14],
    hitSlop: drag === 'bar' ? { top: 0, height: 120 } : undefined,
    onUpdate: (e) => {
      const dy = e.translationY;
      const pulled = Math.min(1, Math.max(0, dy / h));
      x.value = w / 2 + e.translationX * 0.7;
      y.value = h / 2 + (dy > 0 ? dy * 0.75 : dy * 0.12);
      scale.value = 1 - pulled * 0.45;
      crop.value = 1 - pulled * 0.12;
    },
    onDeactivate: (e) => {
      if (e.translationY + e.velocityY * 0.0594 > 170) scheduleOnRN(shrink, e.velocityX * 0.5, e.velocityY * 0.5);
      else settle(e.velocityX * 0.5, e.velocityY * 0.5);
    },
  });

  const frame = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, crop.value));
    const s = Math.max(0.02, scale.value);
    const visible = w * ratio + (h - w * ratio) * k;
    const corner = 30 * (1 - Math.min(1, Math.max(0, s * 20 - 19)));
    if (!still) behind.value = k;
    return {
      opacity: fade.value,
      height: visible,
      borderRadius: (start.radius + (corner - start.radius) * k) / s,
      transform: [{ translateX: x.value - (w * s) / 2 }, { translateY: y.value - (visible * s) / 2 }, { scale: s }],
    };
  });
  const content = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, (crop.value - 0.06) / 0.4)) }));
  const ghost = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, Math.max(0, (crop.value - 0.02) / 0.35)) }));

  return (
    <Close.Provider value={close}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.frame, { width: w, backgroundColor }, frame]}>
          <Animated.View style={[{ width: w, height: h }, content]}>{children}</Animated.View>
          {!still && (
            <Animated.View
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[styles.ghost, { width: start.w, height: start.h, transform: [{ scale: w / start.w }] }, ghost]}
            >
              {start.ghost}
            </Animated.View>
          )}
        </Animated.View>
      </GestureDetector>
    </Close.Provider>
  );
}

const styles = StyleSheet.create({
  frame: { position: 'absolute', left: 0, top: 0, overflow: 'hidden', transformOrigin: 'left top' },
  ghost: { position: 'absolute', left: 0, top: 0, transformOrigin: 'left top' },
});
