import { useEffect, useState } from 'react';

/** Maps BarcodeDetector format names to bwip-js symbology ids. */
export const DETECTOR_TO_BWIP: Record<string, string> = {
  ean_13: 'ean13', ean_8: 'ean8', upc_a: 'upca', upc_e: 'upce', code_128: 'code128', code_39: 'code39',
  code_93: 'code93', itf: 'interleaved2of5', codabar: 'rationalizedCodabar', qr_code: 'qrcode',
  pdf417: 'pdf417', data_matrix: 'datamatrix', aztec: 'azteccode',
};

export const FORMAT_LABELS: Record<string, string> = {
  code128: 'Code 128', ean13: 'EAN-13', ean8: 'EAN-8', upca: 'UPC-A', code39: 'Code 39', interleaved2of5: 'ITF',
  qrcode: 'QR', pdf417: 'PDF417', datamatrix: 'Data Matrix', azteccode: 'Aztec', code93: 'Code 93',
  rationalizedCodabar: 'Codabar', upce: 'UPC-E',
};

const TWO_D = new Set(['qrcode', 'pdf417', 'datamatrix', 'azteccode']);

// bwip-js is ~1 MB: load it only when a barcode is actually drawn (the wallet), never on first paint.
type Bwip = { toSVG: (o: never) => string };
let bwip: Promise<Bwip> | null = null;
const loadBwip = () => (bwip ??= import('bwip-js').then((m) => ((m as unknown as { default?: Bwip }).default ?? (m as unknown as Bwip))));

/** Crisp vector barcode (black on white, the only combination every scanner reads). */
export function Barcode({ value, format, height = 92 }: { value: string; format: string; height?: number }) {
  const [svg, setSvg] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    loadBwip().then((b) => {
      const opts: Record<string, unknown> = { bcid: format, text: value, scale: 3, includetext: false, paddingwidth: 0, paddingheight: 0 };
      if (!TWO_D.has(format)) opts.height = 22;
      let out: string | null = null;
      try {
        out = b.toSVG(opts as never);
      } catch {
        try { out = b.toSVG({ ...opts, bcid: 'code128' } as never); } catch { out = null; } // number doesn't fit the stored symbology
      }
      if (alive) setSvg(out);
    });
    return () => { alive = false; };
  }, [value, format]);

  const h = TWO_D.has(format) ? height * 1.9 : height;
  if (svg === undefined) return <div style={{ height: h }} />;
  if (svg === null) return <div className="py-6 text-center font-mono text-[18px] tracking-widest text-black">{value}</div>;
  return (
    <div
      className="mx-auto flex w-full items-center justify-center [&>svg]:h-full [&>svg]:w-auto [&>svg]:max-w-full"
      style={{ height: h }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
