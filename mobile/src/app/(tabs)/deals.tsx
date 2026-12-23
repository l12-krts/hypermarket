import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { FlyerCover } from '@/features/deals/FlyerCover';
import { byChain, inRows } from '@/features/deals/group';
import { BonusRow, ProductTile } from '@/features/product/Product';
import { shortDate } from '@/lib/format';
import { useI18n, type TKey } from '@/lib/i18n';
import { useChains, useDeals, useFlyers, useOffers, useStatus } from '@/lib/queries';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { ChainTile, useChainName } from '@/ui/Chain';
import { ChainChips, Chip, Chips } from '@/ui/Chip';
import { Empty } from '@/ui/Empty';
import { Enter } from '@/ui/Enter';
import { Icon } from '@/ui/Icon';
import { Press } from '@/ui/Pressable';
import { Head } from '@/ui/Rows';
import { Screen, type Row } from '@/ui/Screen';
import { Segmented } from '@/ui/Segmented';
import { RowsSkeleton, Skeleton } from '@/ui/Skeleton';
import { Txt } from '@/ui/Text';
import { ZoomLink } from '@/ui/Zoom';

type Part = 'offers' | 'bonus' | 'flyers';
const PARTS: Part[] = ['offers', 'bonus', 'flyers'];
const OFFER_CHAINS = ['ab', 'sklavenitis', 'masoutis', 'mymarket', 'galaxias', 'thanopoulos', 'xalkiadakis', 'synka', 'kritikos', 'lidl', 'bazaar'];
const BONUS_CHAINS = ['ab', 'galaxias', 'masoutis', 'mymarket', 'thanopoulos', 'xalkiadakis', 'synka', 'sklavenitis'];
const KINDS: [string, TKey][] = [['percent', 'deals.kind.percent'], ['multibuy', 'deals.kind.multibuy'], ['points', 'deals.kind.points']];

export default function Deals() {
  const { t } = useI18n();
  const asked = useLocalSearchParams<{ part?: Part; at?: string }>();
  const [part, setPart] = useState<Part>('offers');
  useEffect(() => {
    if (asked.part && PARTS.includes(asked.part)) setPart(asked.part);
  }, [asked.part, asked.at]);

  const offers = useOffersPart();
  const bonus = useBonusPart();
  const flyers = useFlyersPart();
  const { head, rows, gap, dim } = { offers, bonus, flyers }[part];
  return (
    <Screen
      title={t('tab.deals')}
      refresh={['offers', 'deals', 'flyers']}
      gap={gap}
      rows={rows.map((r) => ({ key: `${part}-${r.key}`, render: () => <Dim on={dim}>{r.render()}</Dim> }))}
    >
      <Segmented value={part} onChange={setPart} options={PARTS.map((value) => ({ value, label: t(`deals.${value}`) }))} />
      <Enter key={part}>{head}</Enter>
    </Screen>
  );
}

/** Old results stay, faded, while the next ones load. */
function Dim({ on, children }: { on: boolean; children: React.ReactNode }) {
  const opacity = useSharedValue(on ? 0.45 : 1);
  useEffect(() => { opacity.value = withTiming(on ? 0.45 : 1, { duration: 200 }); }, [on, opacity]);
  return <Animated.View style={useAnimatedStyle(() => ({ opacity: opacity.value }))}>{children}</Animated.View>;
}

type PartView = { head: React.ReactNode; rows: Row[]; gap: number; dim: boolean };

const Grid = ({ ratio }: { ratio: number }) => (
  <View style={{ gap: 12 }}>
    {[0, 1, 2].map((i) => (
      <View key={i} style={styles.pair}>
        <Skeleton radius={22} style={{ flex: 1, aspectRatio: ratio }} />
        <Skeleton radius={22} style={{ flex: 1, aspectRatio: ratio }} />
      </View>
    ))}
  </View>
);

function useOffersPart(): PartView {
  const { t } = useI18n();
  const [chain, setChain] = useState<string | null>(null);
  const [kind, setKind] = useState<string | null>(null);
  const { data, isError, isPlaceholderData, refetch } = useOffers(chain, kind);
  const { data: status } = useStatus();
  return {
    gap: 12,
    dim: isPlaceholderData,
    rows: inRows(data ?? [], 2).map((pair, i) => ({
      key: String(pair[0].id),
      render: () => (
        <Enter i={i} style={styles.pair}>
          {pair.map((o) => <ProductTile key={o.id} offer={o} style={{ flex: 1 }} />)}
          {pair.length === 1 && <View style={{ flex: 1 }} />}
        </Enter>
      ),
    })),
    head: (
      <>
        <ChainChips chains={OFFER_CHAINS} value={chain} all={t('deals.all')} onChange={setChain} />
        <Chips>
          {KINDS.map(([k, label]) => <Chip key={k} on={kind === k} label={t(label)} onPress={() => setKind(kind === k ? null : k)} />)}
        </Chips>
        {!data ? (isError ? <Failed onRetry={refetch} /> : <Grid ratio={0.72} />)
          : !data.length && <Empty icon="deals" title={t('deals.empty')} hint={t('deals.emptyHint', { t: status?.scrape_time ?? '06:00' })} />}
      </>
    ),
  };
}

function useBonusPart(): PartView {
  const { c } = useTheme();
  const { t, lang } = useI18n();
  const name = useChainName();
  const [chain, setChain] = useState<string | null>(null);
  const [week, setWeek] = useState(0);
  const { data, isError, isPlaceholderData, refetch } = useDeals(chain, week);
  const label = week === 0 ? t('deals.thisWeek') : week === 1 ? t('deals.lastWeek') : t('deals.weeksAgo', { n: week });
  const step = (icon: 'back' | 'next', to: number, off: boolean, says: TKey) => (
    <Press accessibilityLabel={t(says)} disabled={off} accessibilityState={{ disabled: off }} onPress={() => setWeek(to)} style={[styles.step, off && { opacity: 0.25 }]}>
      <Icon name={icon} size={22} />
    </Press>
  );
  return {
    gap: 0,
    dim: isPlaceholderData,
    rows: byChain(data ?? []).flatMap(([k, deals]) => [
      { key: `h-${k}`, render: () => <Head left={<ChainTile chain={k} size={30} />}>{name(k)}</Head> },
      ...deals.map((d, i) => ({
        key: String(d.id),
        render: () => (
          <View style={[
            { backgroundColor: c.card, overflow: 'hidden' as const, opacity: d.active ? 1 : 0.6 },
            i === 0 && styles.top, i === deals.length - 1 && styles.bottom,
          ]}>
            <BonusRow deal={d} first={!i} />
            {!d.active && <Txt variant="caption" style={styles.ended}>{t('deals.ended')} {shortDate(d.last_seen, lang)}</Txt>}
          </View>
        ),
      })),
    ]),
    head: (
      <>
        <View style={[styles.week, { backgroundColor: c.card }]}>
          {step('back', week + 1, week >= 26, 'deals.earlier')}
          <Txt weight="600">{label}</Txt>
          {step('next', week - 1, week === 0, 'deals.later')}
        </View>
        <ChainChips chains={BONUS_CHAINS} value={chain} all={t('deals.all')} onChange={setChain} />
        {!data ? (isError ? <Failed onRetry={refetch} /> : <RowsSkeleton count={6} />) : !data.length && <Empty icon="deals" title={t('deals.noPoints')} />}
      </>
    ),
  };
}

function useFlyersPart(): PartView {
  const { t, lang } = useI18n();
  const name = useChainName();
  const { list } = useChains();
  const [archive, setArchive] = useState(false);
  const { data, isError, refetch } = useFlyers(archive);
  return {
    gap: 18,
    dim: false,
    rows: inRows(data ?? [], 2).map((pair, i) => ({
      key: `${archive}-${pair[0].id}`,
      render: () => (
        <Enter i={i} style={styles.pair}>
          {pair.map((f) => (
            <View key={f.id} style={{ flex: 1 }}>
              <ZoomLink href={`/flyer/${f.id}`} radius={18} ghost={<FlyerCover flyer={f} />}>
                <Press accessibilityLabel={`${list.length ? name(f.chain) : f.chain_name}, ${f.title}`}><FlyerCover flyer={f} /></Press>
              </ZoomLink>
              <Txt weight="500" numberOfLines={1} style={styles.flyer}>{f.chain_name}</Txt>
              <Txt variant="caption" numberOfLines={1} style={{ marginHorizontal: 4 }}>
                {f.pages.length > 1 ? t('flyers.pages', { n: f.pages.length }) : f.title}, {shortDate(f.first_seen, lang)}
              </Txt>
            </View>
          ))}
          {pair.length === 1 && <View style={{ flex: 1 }} />}
        </Enter>
      ),
    })),
    head: (
      <>
        <Chips>
          <Chip on={!archive} label={t('flyers.current')} onPress={() => setArchive(false)} />
          <Chip on={archive} label={t('flyers.archive')} onPress={() => setArchive(true)} />
        </Chips>
        {!data ? (isError ? <Failed onRetry={refetch} /> : <Grid ratio={0.72} />) : !data.length && <Empty icon="deals" title={t('flyers.empty')} />}
      </>
    ),
  };
}

function Failed({ onRetry }: { onRetry(): void }) {
  const { t } = useI18n();
  return <Empty icon="offline" title={t('common.error')} action={{ label: t('common.retry'), onPress: onRetry }} />;
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: 12 },
  week: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: radius.card, height: 48, paddingHorizontal: 4, marginBottom: 14 },
  step: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  top: { borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card },
  bottom: { borderBottomLeftRadius: radius.card, borderBottomRightRadius: radius.card },
  ended: { marginLeft: 70, marginTop: -6, marginBottom: 10 },
  flyer: { fontSize: 15, lineHeight: 19, marginTop: 8, marginHorizontal: 4 },
});
