import { FORMAT_LABELS } from '@/lib/barcode';
import { CAMERA_TO_BWIP, savedFormat } from './scanFormats';

test('every format the camera reads can be drawn', () => {
  for (const f of Object.values(CAMERA_TO_BWIP)) expect(FORMAT_LABELS[f]).toBeTruthy();
});
test('understands both cameras', () => {
  expect(savedFormat('upc_a')).toBe('upca');
  expect(savedFormat('org.gs1.EAN-13')).toBe('ean13');
  expect(savedFormat('org.iso.QRCode')).toBe('qrcode');
  expect(savedFormat('something new')).toBe('code128');
});
