import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { useI18n } from '@/lib/i18n';
import { CARD_IMAGES } from './cardImages';
import { CARD_RATIO } from './pose';

/** A loyalty card: the drawn art, with its name and last four digits as on the web. */
export function CardFace({ chain, label, number, width }: { chain: string; label?: string | null; number?: string; width: number }) {
  const { t } = useI18n();
  const known = chain in CARD_IMAGES && chain !== 'other';
  const u = width / 340; // the art is drawn 340 wide
  const ink = chain === 'galaxias' ? '#0d3f8f' : '#ffffff';
  const last = number?.replace(/\s/g, '').slice(-4);
  const small = [styles.text, { color: ink, fontSize: 12 * u, bottom: 12 * u }];
  return (
    <View style={{ width, height: width / CARD_RATIO, borderRadius: 14 * u, borderCurve: 'continuous', overflow: 'hidden' }}>
      <Image source={CARD_IMAGES[known ? chain : 'other']} style={StyleSheet.absoluteFill} contentFit="fill" accessible={false} />
      {!known && (
        <Text numberOfLines={1} allowFontScaling={false} style={[styles.text, styles.name, { fontSize: 28 * u, left: 22 * u, right: 22 * u, top: 20 * u }]}>
          {label || t('wallet.card')}
        </Text>
      )}
      {known && !!label && <Text numberOfLines={1} allowFontScaling={false} style={[small, { left: 18 * u, right: 110 * u }]}>{label}</Text>}
      {!!last && <Text allowFontScaling={false} style={[small, { right: 18 * u, letterSpacing: 1.4 * u }]}>•••• {last}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  text: { position: 'absolute', fontWeight: '600' },
  name: { color: '#ffffff', fontWeight: '800', letterSpacing: -0.4 },
});
