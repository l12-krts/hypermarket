import { barcodeSvg, is2D } from './barcode';

test('draws a barcode, stretching only the ones with bars', () => {
  expect(barcodeSvg('5201266048219', 'code128')).toMatch(/^<svg preserveAspectRatio="none" /);
  const qr = barcodeSvg('hello', 'qrcode');
  expect(qr).toMatch(/^<svg /);
  expect(qr).not.toContain('preserveAspectRatio');
  expect(is2D('qrcode')).toBe(true);
});
test('a number that does not fit becomes Code 128', () => {
  expect(barcodeSvg('123', 'ean13')).toBe(barcodeSvg('123', 'code128'));
});
test('nothing to draw', () => {
  expect(barcodeSvg('  ', 'code128')).toBeNull();
  expect(barcodeSvg('κάρτα', 'code128')).toBeNull();
});
