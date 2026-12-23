import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import { Icon } from './Icon';

/** A product photo on a soft tile. Shop photos have a white background, so the tint lies over the photo, not behind it. */
export function ProductImage({ src, size = 44, ratio = 1, radius = 14 }: { src: string | null | undefined; size?: DimensionValue; ratio?: number; radius?: number }) {
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <View style={[styles.box, { width: size, aspectRatio: ratio, borderRadius: radius }]} aria-hidden>
      {src && failed !== src
        ? <Image source={src} style={styles.photo} contentFit="contain" transition={180} recyclingKey={src} onError={() => setFailed(src)} />
        : <Icon name="bag" size={22} color="#9aa19a" weight="regular" />}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.tint]} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  photo: { width: '82%', height: '82%' },
  tint: { backgroundColor: 'rgba(40,46,20,0.05)' },
});
