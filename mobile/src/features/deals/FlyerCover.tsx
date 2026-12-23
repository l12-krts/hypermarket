import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useChains } from '@/lib/queries';
import type { Flyer } from '@/lib/types';
import { ChainTile } from '@/ui/Chain';
import { Txt } from '@/ui/Text';

export const COVER_RATIO = 0.72;

/** The flyer's first page, or a page in the chain's colour when there is no picture. */
export function FlyerCover({ flyer: f }: { flyer: Flyer }) {
  const { map } = useChains();
  const [failed, setFailed] = useState(false);
  const src = f.cover ?? f.pages[0];
  return (
    <View style={[styles.cover, { backgroundColor: map[f.chain]?.color ?? '#16a34a' }]}>
      {src && !failed
        ? <Image source={src} style={[StyleSheet.absoluteFill, { backgroundColor: '#ffffff' }]} contentFit="cover" contentPosition="top" transition={180} onError={() => setFailed(true)} />
        : <Txt numberOfLines={5} style={styles.title}>{f.title}</Txt>}
      <ChainTile chain={f.chain} size={38} />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { width: '100%', aspectRatio: COVER_RATIO, borderRadius: 18, borderCurve: 'continuous', overflow: 'hidden', padding: 12 },
  title: { position: 'absolute', top: 62, left: 14, right: 14, color: '#ffffff', fontFamily: 'Allo-Bold', fontSize: 21, lineHeight: 25 },
});
