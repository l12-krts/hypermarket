import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Flashlight, CameraOff } from 'lucide-react';
import { useI18n } from '../lib/i18n';

export type ScanResult = { rawValue: string; format: string };

type Detector = { detect: (src: HTMLVideoElement) => Promise<{ rawValue: string; format: string }[]> };

async function makeDetector(formats: string[]): Promise<Detector> {
  // Native BarcodeDetector where it exists (Android Chrome), the zxing-wasm ponyfill everywhere else (iOS Safari).
  const g = globalThis as unknown as { BarcodeDetector?: { new (o: { formats: string[] }): Detector; getSupportedFormats(): Promise<string[]> } };
  if (g.BarcodeDetector) {
    try {
      const supported = await g.BarcodeDetector.getSupportedFormats();
      const use = formats.filter((f) => supported.includes(f));
      if (use.length) return new g.BarcodeDetector({ formats: use });
    } catch { /* fall through */ }
  }
  const { BarcodeDetector } = await import('barcode-detector/ponyfill');
  return new BarcodeDetector({ formats: formats as never }) as unknown as Detector;
}

/**
 * Live camera barcode scanner. Stops the camera as soon as it reads a code (and on unmount),
 * vibrates once on success. `formats` narrows detection: products are EAN/UPC, cards are anything.
 */
export function Scanner({ onResult, formats, hint }: { onResult: (r: ScanResult) => void; formats: string[]; hint: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<'starting' | 'scanning' | 'denied' | 'none'>('starting');
  const [torch, setTorch] = useState(false);
  const [torchAvailable, setTorchAvailable] = useState(false);
  const stream = useRef<MediaStream | null>(null);
  const done = useRef(false);
  const { t } = useI18n();

  useEffect(() => {
    let raf = 0;
    let cancelled = false;
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) return setState('none');
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (cancelled) return s.getTracks().forEach((tr) => tr.stop());
        stream.current = s;
        const caps = (s.getVideoTracks()[0]?.getCapabilities?.() ?? {}) as { torch?: boolean };
        setTorchAvailable(!!caps.torch);
        const v = video.current!;
        v.srcObject = s;
        await v.play();
        setState('scanning');
        const detector = await makeDetector(formats);
        let last = 0;
        const tick = async (now: number) => {
          if (cancelled || done.current) return;
          if (now - last > 140 && v.readyState >= 2) {
            last = now;
            try {
              const codes = await detector.detect(v);
              if (codes.length && !done.current) {
                done.current = true;
                navigator.vibrate?.(30);
                onResult({ rawValue: codes[0].rawValue, format: codes[0].format });
                return;
              }
            } catch { /* frame not ready */ }
          }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      } catch (e) {
        setState((e as DOMException)?.name === 'NotAllowedError' ? 'denied' : 'none');
      }
    })();
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      stream.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, [formats, onResult]);

  const toggleTorch = async () => {
    const track = stream.current?.getVideoTracks()[0];
    if (!track) return;
    await track.applyConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] }).catch(() => {});
    setTorch(!torch);
  };

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[22px] bg-black">
      <video ref={video} playsInline muted className="size-full object-cover" />
      {state === 'scanning' && (
        <>
          {/* Viewfinder: dimmed edges and a scanning line (constant motion → linear) */}
          <div className="pointer-events-none absolute inset-x-[12%] top-[28%] bottom-[28%] rounded-[18px] shadow-[0_0_0_9999px_rgb(0_0_0/0.35)] ring-2 ring-white/90">
            <motion.div
              className="absolute inset-x-3 h-[2px] rounded-full bg-[var(--accent-fill)] shadow-[0_0_12px_var(--accent-fill)]"
              animate={{ top: ['12%', '88%', '12%'] }}
              transition={{ duration: 2.4, ease: 'linear', repeat: Infinity }}
            />
          </div>
          <p className="absolute inset-x-0 bottom-3 text-center text-[13.5px] font-medium text-white/90">{hint}</p>
          {torchAvailable && (
            <button onClick={toggleTorch} aria-label={t('scan.torch')}
              className={`pressable absolute right-3 top-3 grid size-10 place-items-center rounded-full ${torch ? 'bg-white text-black' : 'bg-black/40 text-white'}`}>
              <Flashlight size={18} />
            </button>
          )}
        </>
      )}
      {(state === 'denied' || state === 'none') && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-white/85">
          <CameraOff size={28} />
          <p className="text-[14px]">{state === 'denied' ? t('scan.permission') : t('scan.noCamera')}</p>
        </div>
      )}
    </div>
  );
}
