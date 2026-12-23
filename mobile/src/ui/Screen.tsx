import type { ReactElement, ReactNode } from 'react';
import { Platform, RefreshControl, StyleSheet, View } from 'react-native';
import Animated, { makeMutable, useAnimatedScrollHandler, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRefresh } from '@/lib/refresh';
import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/useTheme';
import { BAR, ScreenBar, TopBar } from './TopBar';

const ios = Platform.OS === 'ios';
/** 0: the whole tab bar, 1: only the current tab. iOS shrinks its own bar. */
export const shrunk = makeMutable(0);

function useShrinkBar(active: boolean) {
  const last = useSharedValue(0);
  const goal = useSharedValue(0);
  return useAnimatedScrollHandler((e) => {
    if (!active) return;
    const y = e.contentOffset.y;
    const d = y - last.value;
    if (Math.abs(d) < 6) return;
    last.value = y;
    const atEnd = y > e.contentSize.height - e.layoutMeasurement.height - 4;
    const to = d > 0 && y > 40 && !atEnd ? 1 : d < 0 ? 0 : goal.value;
    if (to === goal.value && shrunk.value === to) return;
    goal.value = to;
    shrunk.value = withSpring(to, spring(0.4));
  });
}

/** How far content starts below the top of the screen, and ends above the bottom. */
export function useInsets({ tab = false } = {}) {
  const { top, bottom } = useSafeAreaInsets();
  return { paddingTop: (ios && tab ? 0 : top) + BAR + 8, paddingBottom: ios && tab ? 32 : bottom + (tab ? 110 : 32) };
}

export type Row = { key: string; render(): ReactElement };

type ScreenProps = {
  title: string;
  /** Shown above `rows`, or on its own. */
  children?: ReactNode;
  /** Long content, drawn as it scrolls into view. */
  rows?: Row[];
  /** Gap between rows. */
  gap?: number;
  /** What a pull down loads again. */
  refresh?: string[];
  /** On pages opened over the tabs. */
  onClose?(): void;
  back?: boolean;
  right?: ReactNode;
};

/** Every scrolling page: the floating bar, room for it, pull to refresh, and a tab bar that shrinks on scroll. */
export function Screen({ title, children, rows, gap = 0, refresh, onClose, back, right }: ScreenProps) {
  const { c } = useTheme();
  const tab = !onClose;
  const insets = useInsets({ tab });
  const onScroll = useShrinkBar(tab && !ios);
  const { refreshing, onRefresh } = useRefresh(refresh);
  const common = {
    ...(ios ? {} : { onScroll, scrollEventThrottle: 16 }),
    contentInsetAdjustmentBehavior: tab ? 'automatic' as const : 'never' as const,
    showsVerticalScrollIndicator: false,
    keyboardShouldPersistTaps: 'handled' as const,
    keyboardDismissMode: 'on-drag' as const,
    contentContainerStyle: [styles.content, insets],
    refreshControl: refresh && (
      <RefreshControl refreshing={refreshing} onRefresh={onRefresh} progressViewOffset={insets.paddingTop} tintColor={c.muted} colors={[c.accentFill]} progressBackgroundColor={c.card} />
    ),
  };
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {rows ? (
        <Animated.FlatList
          {...common}
          data={rows}
          keyExtractor={(r) => r.key}
          renderItem={({ item }) => item.render()}
          ListHeaderComponent={<>{children}</>}
          ItemSeparatorComponent={gap ? () => <View style={{ height: gap }} /> : undefined}
          initialNumToRender={8}
          windowSize={9}
        />
      ) : (
        <Animated.ScrollView {...common}>{children}</Animated.ScrollView>
      )}
      {onClose ? <ScreenBar title={title} onClose={onClose} back={back} right={right} /> : <TopBar title={title} />}
    </View>
  );
}

const styles = StyleSheet.create({ content: { paddingHorizontal: 16 } });
