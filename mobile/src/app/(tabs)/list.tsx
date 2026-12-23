import Animated, { FadeIn, FadeOut, LinearTransition, ReduceMotion } from 'react-native-reanimated';
import { View } from 'react-native';
import { AddField } from '@/features/list/AddField';
import { ListRow } from '@/features/list/ListRow';
import { basket } from '@/features/list/optimizer';
import { OptimizerCard } from '@/features/list/OptimizerCard';
import { useI18n } from '@/lib/i18n';
import { useClearChecked, useDeleteItem, useLists, useOptimize, usePatchItem } from '@/lib/queries';
import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/useTheme';
import { Empty } from '@/ui/Empty';
import { Enter } from '@/ui/Enter';
import { Press } from '@/ui/Pressable';
import { Group } from '@/ui/Rows';
import { Screen } from '@/ui/Screen';
import { RowsSkeleton } from '@/ui/Skeleton';
import { Txt } from '@/ui/Text';

const { stiffness, damping } = spring(0.42);
/** Rows travel to their new place when one is ticked, added or deleted. */
const TRAVEL = LinearTransition.springify().mass(1).stiffness(stiffness).damping(damping).reduceMotion(ReduceMotion.System);

export default function List() {
  const { c } = useTheme();
  const { t } = useI18n();
  const lists = useLists();
  const list = lists.data?.[0];
  const patch = usePatchItem(list?.id ?? 0);
  const remove = useDeleteItem(list?.id ?? 0);
  const clear = useClearChecked(list?.id ?? 0);
  const best = basket(useOptimize(list).data);
  const items = list?.items ?? [];
  const sorted = [...items.filter((i) => !i.checked), ...items.filter((i) => i.checked)];
  const waiting = items.some((i) => !i.checked && i.product);

  return (
    <Screen title={t('list.title')} refresh={['lists', 'optimize']}>
      <View style={{ height: 6 }} />
      <AddField />
      {!list ? (lists.isError
        ? <Empty icon="offline" title={t('common.error')} action={{ label: t('common.retry'), onPress: () => { lists.refetch(); } }} />
        : <RowsSkeleton />)
        : !items.length ? <Enter><Empty icon="list" title={t('list.empty')} hint={t('list.emptyHint')} /></Enter>
        : (
          <>
            {best && waiting && <Enter><OptimizerCard basket={best} /></Enter>}
            <Animated.View layout={TRAVEL}>
              <Group>
                {sorted.map((item, i) => (
                  <Animated.View key={item.id} layout={TRAVEL} entering={FadeIn.duration(220)} exiting={FadeOut.duration(140)}>
                    <ListRow
                      item={item}
                      first={!i}
                      onCheck={(checked) => patch.mutate({ id: item.id, body: { checked } })}
                      onQty={(qty) => patch.mutate({ id: item.id, body: { qty } })}
                      onDelete={() => remove.mutate(item.id)}
                    />
                  </Animated.View>
                ))}
              </Group>
            </Animated.View>
            {items.some((i) => i.checked) && (
              <Animated.View layout={TRAVEL} entering={FadeIn} exiting={FadeOut.duration(120)}>
                <Press onPress={() => clear.mutate()} style={{ minHeight: 48, justifyContent: 'center', alignItems: 'center', marginTop: 10 }}>
                  <Txt weight="600" color={c.muted}>{t('list.clearChecked')}</Txt>
                </Press>
              </Animated.View>
            )}
          </>
        )}
    </Screen>
  );
}
