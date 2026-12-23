import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '@/lib/i18n';
import { useNotifications } from '@/lib/queries';
import { useTheme } from '@/theme/useTheme';
import { GlassButton } from './Glass';
import { OfflineNote } from './OfflineNote';
import { Txt } from './Text';
import { ZoomLink } from './Zoom';

export const BAR = 54;

function Bar({ title, left, right, below, onDark }: { title: string; left?: ReactNode; right?: ReactNode; below?: ReactNode; onDark?: boolean }) {
  const { top } = useSafeAreaInsets();
  const { c } = useTheme();
  return (
    <View style={styles.wrap} pointerEvents="box-none">
      {/* Content fades out under the bar instead of meeting a line. */}
      {!onDark && (
        <LinearGradient
          pointerEvents="none"
          colors={[c.bg, c.bg, `${c.bg}00`]}
          locations={[0, 0.45, 1]}
          style={[styles.fade, { height: top + 70 }]}
        />
      )}
      <View style={[styles.row, { marginTop: top }]} pointerEvents="box-none">
        <View style={styles.side}>{left}</View>
        <Txt accessibilityRole="header" weight="600" color={onDark ? '#ffffff' : undefined} numberOfLines={1} maxFontSizeMultiplier={1.4} style={styles.title}>
          {title}
        </Txt>
        <View style={styles.side}>{right}</View>
      </View>
      {below}
    </View>
  );
}

/** The bar on the tabs. Its buttons grow into full-screen pages. */
export function TopBar({ title }: { title: string }) {
  const { t } = useI18n();
  const unread = useNotifications().data?.filter((n) => !n.read).length ?? 0;
  return (
    <Bar
      title={title}
      below={<OfflineNote />}
      left={<ZoomLink href="/wallet" radius={23}><GlassButton icon="wallet" label={t('wallet.title')} /></ZoomLink>}
      right={
        <ZoomLink href="/notifications" radius={23} ghost={<GlassButton icon="bell" label="" />}>
          <GlassButton icon="bell" label={t('watch.inbox')} badge={unread > 9 ? '9+' : unread ? String(unread) : undefined} />
        </ZoomLink>
      }
    />
  );
}

/** The bar on full-screen pages. */
export function ScreenBar({ title, onClose, back, right, onDark }: {
  title: string; onClose(): void; back?: boolean; right?: ReactNode; onDark?: boolean;
}) {
  const { t } = useI18n();
  return (
    <Bar
      title={title}
      onDark={onDark}
      left={<GlassButton icon={back ? 'back' : 'close'} label={t(back ? 'common.back' : 'common.close')} onDark={onDark} onPress={onClose} />}
      right={right}
    />
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0 },
  fade: { position: 'absolute', top: 0, left: 0, right: 0 },
  row: { height: BAR, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  side: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, textAlign: 'center', fontSize: 17, lineHeight: 22, letterSpacing: -0.2 },
});
