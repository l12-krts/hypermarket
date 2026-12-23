import type { BarcodeType } from 'expo-camera';

/** The camera's name for a format → the name it is saved and drawn with. */
export const CAMERA_TO_BWIP: Record<string, string> = {
  ean13: 'ean13', ean8: 'ean8', upc_a: 'upca', upc_e: 'upce', code128: 'code128', code39: 'code39', code93: 'code93',
  itf14: 'interleaved2of5', codabar: 'rationalizedCodabar', qr: 'qrcode', pdf417: 'pdf417', datamatrix: 'datamatrix', aztec: 'azteccode',
};
export const ALL_FORMATS = Object.keys(CAMERA_TO_BWIP) as BarcodeType[];
export const PRODUCT_FORMATS: BarcodeType[] = ['ean13', 'ean8', 'upc_a', 'upc_e'];

/** iPhone's camera says "org.gs1.EAN-13" and the like, and reads a UPC-A as an EAN-13 with a zero in front. */
export function savedFormat(type: string): string {
  if (type in CAMERA_TO_BWIP) return CAMERA_TO_BWIP[type];
  const key = type.toLowerCase().replace(/^org\.(gs1|iso|ansi)\./, '').replace(/[^a-z0-9]/g, '');
  const ios: Record<string, string> = {
    ean13: 'ean13', ean8: 'ean8', upce: 'upce', code128: 'code128', code39: 'code39', code93: 'code93', itf14: 'interleaved2of5',
    interleaved2of5: 'interleaved2of5', codabar: 'rationalizedCodabar', qrcode: 'qrcode', pdf417: 'pdf417', datamatrix: 'datamatrix', aztec: 'azteccode',
  };
  return ios[key] ?? 'code128';
}
