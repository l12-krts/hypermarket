import { useMemo, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { chartPath, lowestByDay, nearest } from '@/lib/chart';
import { eur, shortDate } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import type { Product } from '@/lib/types';
import { useTheme } from '@/theme/useTheme';
import { useChainName } from '@/ui/Chain';
import { Price } from '@/ui/Price';
import { Group } from '@/ui/Rows';
import { Txt } from '@/ui/Text';

const H = 118;

/** The lowest price over time. Slide a finger along it to read any day. */
export function PriceChart({ history }: { history: NonNullable<Product['history']> }) {
  const { c } = useTheme();
  const { t, lang } = useI18n();
  const name = useChainName();
  const points = useMemo(() => lowestByDay(history), [history]);
  const [width, setWidth] = useState(0);
  const [touched, setTouched] = useState<number | null>(null);

  if (points.length < 2) {
    return <Group style={styles.box}><Txt variant="sub" style={{ textAlign: 'center', paddingVertical: 10 }}>{t('product.historyEmpty')}</Txt></Group>;
  }
  const last = points.length - 1;
  const at = Math.min(touched ?? last, last);
  const p = points[at];
  const { xs, ys, line, area } = chartPath(points, Math.max(width, 1), H);
  const read = (e: GestureResponderEvent) => setTouched(nearest(xs, e.nativeEvent.locationX));
  return (
    <Group style={styles.box}>
      <View style={styles.reading}>
        <Txt variant="sub" numberOfLines={1} style={{ flex: 1 }}>{shortDate(p.day, lang)}, {name(p.chain)}</Txt>
        <Price value={p.price} size="lg" />
      </View>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${t('product.history')}: ${points.map((x) => `${shortDate(x.day, lang)} ${eur(x.price)}`).slice(-6).join(', ')}`}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={read}
        onResponderMove={read}
        onResponderRelease={() => setTouched(null)}
        onResponderTerminate={() => setTouched(null)}
        style={{ height: H }}
      >
        {width > 0 && (
          <View pointerEvents="none">
            <Svg width={width} height={H}>
              <Path d={area} fill={c.accentSoft} />
              <Path d={line} fill="none" stroke={c.accent} strokeWidth={2.5} strokeLinejoin="round" />
              {touched !== null && <Line x1={xs[at]} x2={xs[at]} y1={2} y2={H} stroke={c.muted} strokeWidth={1} opacity={0.5} />}
              <Circle cx={xs[at]} cy={ys[at]} r={5.5} fill={c.accent} stroke={c.card} strokeWidth={2.5} />
            </Svg>
          </View>
        )}
      </View>
      <View style={styles.ends}>
        <Txt variant="caption">{shortDate(points[0].day, lang)}</Txt>
        <Txt variant="caption">{shortDate(points[last].day, lang)}</Txt>
      </View>
    </Group>
  );
}

const styles = StyleSheet.create({
  box: { padding: 14 },
  reading: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
  ends: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
});
