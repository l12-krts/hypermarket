import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { useI18n } from '@/lib/i18n';
import { useChains } from '@/lib/queries';
import { CHAIN_LOGOS } from './chainLogos';
import { Txt } from './Text';

/** What to call a chain in the chosen language. */
export function useChainName() {
  const { map } = useChains();
  const { lang } = useI18n();
  return (key: string | null | undefined) => {
    const c = key ? map[key] : undefined;
    return c ? (lang === 'en' ? c.name_en : c.name) : (key ?? '');
  };
}

/** The chain's own mark on a white tile, or its first letters on its colour. */
export function ChainTile({ chain, size = 28 }: { chain: string; size?: number }) {
  const { map } = useChains();
  const box = { width: size, height: size, borderRadius: size * 0.28 };
  const logo = CHAIN_LOGOS[chain];
  if (logo) {
    return (
      <View style={[styles.tile, styles.white, box]} aria-hidden>
        <Image source={logo} style={{ width: size * 0.82, height: size * 0.82 }} contentFit="contain" />
      </View>
    );
  }
  const letters = (map[chain]?.name ?? chain).replace(/[^\p{L}]/gu, '').slice(0, 2);
  return (
    <View style={[styles.tile, box, { backgroundColor: map[chain]?.color ?? '#6b7280' }]} aria-hidden>
      <Text allowFontScaling={false} style={{ color: '#ffffff', fontWeight: '700', fontSize: size * 0.36 }}>{letters}</Text>
    </View>
  );
}

/** Small mark and name, under a price. */
export function StoreLine({ chain, size = 18 }: { chain: string; size?: number }) {
  const name = useChainName();
  return (
    <View style={styles.line}>
      <ChainTile chain={chain} size={size} />
      <Txt variant="caption" numberOfLines={1} style={{ flexShrink: 1 }}>{name(chain)}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  white: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: 'rgba(0,0,0,0.08)' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
