import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeOut, LinearTransition, ReduceMotion } from 'react-native-reanimated';
import { productIdFromUrl } from '@/features/notifications/parse';
import { WatchCard } from '@/features/notifications/WatchCard';
import { openProduct } from '@/features/product/Product';
import { timeAgo } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { useMarkRead, useNotifications, useWatchlist, useWatchToggle } from '@/lib/queries';
import type { Notice, WatchItem } from '@/lib/types';
import { useTheme } from '@/theme/useTheme';
import { Empty } from '@/ui/Empty';
import { Enter } from '@/ui/Enter';
import { Icon } from '@/ui/Icon';
import { Group, Row } from '@/ui/Rows';
import { Screen } from '@/ui/Screen';
import { Segmented } from '@/ui/Segmented';
import { RowsSkeleton } from '@/ui/Skeleton';
import { Txt } from '@/ui/Text';
import { toast } from '@/ui/Toast';
import { useClose, ZoomScreen } from '@/ui/Zoom';

export default function NotificationsPage() {
  return <ZoomScreen drag="bar"><Notifications /></ZoomScreen>;
}

function Notifications() {
  const { t } = useI18n();
  const close = useClose();
  const [part, setPart] = useState<'alerts' | 'watch'>('alerts');
  return (
    <Screen title={t('watch.inbox')} onClose={close} refresh={['notifications', 'watchlist']}>
      <View style={{ height: 6 }} />
      <Segmented value={part} onChange={setPart} options={[{ value: 'alerts', label: t('watch.inbox') }, { value: 'watch', label: t('watch.title') }]} />
      {part === 'alerts' ? <Alerts /> : <Watching />}
    </Screen>
  );
}

function Alerts() {
  const { t } = useI18n();
  const { data, isError, refetch } = useNotifications();
  const markRead = useMarkRead();
  // The dots stay for as long as the page is open, though the server is told at once.
  const fresh = useRef(new Set<number>());
  const unread = data?.filter((n) => !n.read) ?? [];
  unread.forEach((n) => fresh.current.add(n.id));
  const waiting = unread.length > 0;
  const { mutate } = markRead;
  useEffect(() => { if (waiting) mutate(); }, [waiting, mutate]);

  if (!data) return isError ? <Empty icon="offline" title={t('common.error')} action={{ label: t('common.retry'), onPress: () => { refetch(); } }} /> : <RowsSkeleton />;
  if (!data.length) return <Enter><Empty icon="bell" title={t('watch.noNotices')} hint={t('watch.emptyHint')} /></Enter>;
  return <Enter><Group>{data.map((n, i) => <AlertRow key={n.id} notice={n} first={!i} fresh={fresh.current.has(n.id)} />)}</Group></Enter>;
}

function AlertRow({ notice: n, first, fresh }: { notice: Notice; first: boolean; fresh: boolean }) {
  const { c } = useTheme();
  const { lang } = useI18n();
  const id = productIdFromUrl(n.url);
  return (
    <Row
      first={first}
      onPress={id ? () => openProduct(id) : undefined}
      left={<View style={[styles.bell, { backgroundColor: c.accentSoft }]}><Icon name="bell" size={22} color={c.accent} /></View>}
      title={n.title}
      sub={<><Txt variant="sub">{n.body}</Txt><Txt variant="caption">{timeAgo(n.created_at, lang)}</Txt></>}
      right={fresh && <View style={[styles.dot, { backgroundColor: c.accentFill }]} />}
    />
  );
}

function Watching() {
  const { t } = useI18n();
  const { data, isError, refetch } = useWatchlist();
  const { add, remove } = useWatchToggle();
  const stop = (w: WatchItem) => {
    remove.mutate(w.id);
    toast(t('watch.removed'), 'trash', { label: t('common.undo'), onPress: () => add.mutate(w.product) });
  };
  if (!data) return isError ? <Empty icon="offline" title={t('common.error')} action={{ label: t('common.retry'), onPress: () => { refetch(); } }} /> : <RowsSkeleton />;
  if (!data.length) return <Enter><Empty icon="bell" title={t('watch.empty')} hint={t('watch.emptyHint')} /></Enter>;
  return (
    <Enter style={{ gap: 12 }}>
      {data.map((w) => (
        <Animated.View key={w.product.id} layout={LinearTransition.duration(260).reduceMotion(ReduceMotion.System)} exiting={FadeOut.duration(140)}>
          <WatchCard item={w} onRemove={() => stop(w)} />
        </Animated.View>
      ))}
    </Enter>
  );
}

const styles = StyleSheet.create({
  bell: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 9, height: 9, borderRadius: 5 },
});
