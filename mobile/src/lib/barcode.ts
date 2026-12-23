/** Draws barcodes as SVG text. */
import { toSVG } from 'bwip-js/generic';

export const FORMAT_LABELS: Record<string, string> = {
  code128: 'Code 128', ean13: 'EAN-13', ean8: 'EAN-8', upca: 'UPC-A', upce: 'UPC-E', code39: 'Code 39', code93: 'Code 93',
  interleaved2of5: 'ITF', rationalizedCodabar: 'Codabar', qrcode: 'QR', pdf417: 'PDF417', datamatrix: 'Data Matrix', azteccode: 'Aztec',
};

const TWO_D = new Set(['qrcode', 'pdf417', 'datamatrix', 'azteccode']);
export const is2D = (format: string) => TWO_D.has(format);

/** Black on white. A number that does not fit its format is drawn as Code 128; null when there is nothing to draw. */
export function barcodeSvg(value: string, format: string): string | null {
  const text = value.trim();
  if (!text) return null;
  // Bars hold plain Latin characters only; anything else would draw a code that reads as something different.
  if (!is2D(format) && /[^\x20-\x7e]/.test(text)) return null;
  const draw = (bcid: string) => {
    const svg = toSVG({ bcid, text, scale: 2, includetext: false, ...(!is2D(bcid) && { height: 20 }) });
    // Bars may stretch to the space they get; the squares of a 2D code may not.
    return is2D(bcid) ? svg : svg.replace('<svg ', '<svg preserveAspectRatio="none" ');
  };
  try {
    return draw(format);
  } catch {
    try { return draw('code128'); } catch { return null; }
  }
}
