import { useMemo } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { barcodeSvg, is2D } from '@/lib/barcode';
import { Txt } from '@/ui/Text';

/** A crisp barcode, black on white: the only colours every till reads. */
export function BarcodeView({ value, format, height }: { value: string; format: string; height: number }) {
  const svg = useMemo(() => barcodeSvg(value, format), [value, format]);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={value} style={{ height, alignItems: 'center', justifyContent: 'center' }}>
      {svg
        ? <SvgXml xml={svg} width={is2D(format) ? height : '100%'} height={height} />
        : <Txt color="#111111" style={{ fontSize: 20, letterSpacing: 2 }}>{value}</Txt>}
    </View>
  );
}
