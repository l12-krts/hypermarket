import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '@/lib/i18n';
import { useNotifications } from '@/lib/queries';
import { useTheme } from '@/theme/useTheme';
import { GlassButton } from './Glass';
import { OfflineNote } from './OfflineNote';
import { Txt } from './Text';

const BAR = 56;

/** How far content starts below the top of the screen. iOS adds the status bar to scroll views itself. */
export function useTopBarInset(): number {
  const { top } = useSafeAreaInsets();
  return (Platform.OS === 'ios' ? 0 : top) + BAR + 8;
}

/** For the first scroll view of a tab: clears the floating bars, and lets the tab bar shrink on scroll. */
export function useScreenScroll() {
  const paddingTop = useTopBarInset();
  return {
    contentInsetAdjustmentBehavior: 'automatic' as const,
    contentContainerStyle: { paddingTop, paddingHorizontal: 16, paddingBottom: 32, gap: 12 },
  };
}

function Bar({ title, left, right, below }: { title: string; left?: ReactNode; right?: ReactNode; below?: ReactNode }) {
  const { top } = useSafeAreaInsets();
  const { c } = useTheme();
  return (
    <View style={styles.wrap} pointerEvents="box-none">
      {/* Content fades out under the bar instead of meeting a line. */}
      <LinearGradient
        pointerEvents="none"
        colors={[c.bg, c.bg, `${c.bg}00`]}
        locations={[0, 0.55, 1]}
        style={[styles.fade, { height: top + BAR + 20 }]}
      />
      <View style={[styles.row, { marginTop: top }]} pointerEvents="box-none">
        <View style={styles.side}>{left}</View>
        <Txt accessibilityRole="header" weight="600" numberOfLines={1} maxFontSizeMultiplier={1.4} style={styles.title}>{title}</Txt>
        <View style={styles.side}>{right}</View>
      </View>
      {below}
    </View>
  );
}

/** The bar on Home, Deals and List. Its buttons grow into full-screen pages. */
export function TopBar({ title }: { title: string }) {
  const { t } = useI18n();
  const unread = useNotifications().data?.filter((n) => !n.read).length ?? 0;
  return (
    <Bar
      title={title}
      below={<OfflineNote />}
      left={
        <Link href="/wallet" asChild>
          <Link.AppleZoom><GlassButton icon="wallet" label={t('wallet.title')} /></Link.AppleZoom>
        </Link>
      }
      right={
        <Link href="/notifications" asChild>
          <Link.AppleZoom>
            <GlassButton icon="bell" label={t('watch.inbox')} badge={unread > 9 ? '9+' : unread ? String(unread) : undefined} />
          </Link.AppleZoom>
        </Link>
      }
    />
  );
}

/** The bar on full-screen pages. */
export function ScreenBar({ title, onClose, back, right }: { title: string; onClose(): void; back?: boolean; right?: ReactNode }) {
  const { t } = useI18n();
  return (
    <Bar
      title={title}
      left={<GlassButton icon={back ? 'back' : 'close'} label={t(back ? 'common.back' : 'common.close')} onPress={onClose} />}
      right={right}
    />
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0 },
  fade: { position: 'absolute', top: 0, left: 0, right: 0 },
  row: { height: BAR, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  side: { width: 48, alignItems: 'center' },
  title: { flex: 1, textAlign: 'center', fontSize: 17, lineHeight: 22 },
});
