import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { HoldButton, toast } from 'krts.ui';
import { Keyboard, Plus, ScanLine, Sun, WalletCards, Trash2 } from 'lucide-react';
import { api, type Card } from '../lib/api';
import { useCards, useChains } from '../lib/queries';
import { useI18n } from '../lib/i18n';
import { PageHeader, IconButton } from '../components/Shell';
import { CardArt } from '../components/CardArt';
import { Barcode, DETECTOR_TO_BWIP, FORMAT_LABELS } from '../components/Barcode';
import { Sheet } from '../components/Sheet';
import { Scanner, type ScanResult } from '../components/Scanner';
import { Empty, PrimaryButton } from '../components/ui';
import { EASE_OUT, layoutSpring } from '../lib/motion';

const PEEK = 58; // how much of each stacked card shows, like Wallet

function useWidth(ref: React.RefObject<HTMLElement | null>) {
  const [w, setW] = useState(360);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

export function Wallet() {
  const { t } = useI18n();
  const cards = useCards();
  const [selected, setSelected] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [bright, setBright] = useState<Card | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const width = Math.min(useWidth(box), 440);
  const cardH = width / 1.586;
  const list = useMemo(() => [...(cards.data ?? [])].sort((a, b) => a.position - b.position || a.id - b.id), [cards.data]);
  const sel = list.find((c) => c.id === selected) ?? null;
  const panelH = 220;

  const qc = useQueryClient();
  const del = useMutation({
    mutationFn: (id: number) => api.del(`/cards/${id}`),
    onSuccess: () => { setSelected(null); qc.invalidateQueries({ queryKey: ['cards'] }); toast(t('wallet.deleted')); },
  });

  // Positions: stacked (each card peeks) or one card up top with the rest piled underneath.
  const others = list.filter((c) => c.id !== selected);
  const pileTop = cardH + 16 + panelH + 28;
  const pos = (c: Card) => {
    if (!sel) return { y: list.indexOf(c) * PEEK, scale: 1, opacity: 1 };
    if (c.id === sel.id) return { y: 0, scale: 1, opacity: 1 };
    const k = others.indexOf(c);
    return { y: pileTop + Math.min(k, 3) * 9, scale: 0.96, opacity: k > 3 ? 0 : 1 };
  };
  const height = sel ? pileTop + Math.min(others.length, 4) * 9 + (others.length ? 60 : 0) : Math.max(0, (list.length - 1) * PEEK + cardH);

  return (
    <div>
      <PageHeader
        title={t('wallet.title')}
        actions={<IconButton label={t('wallet.add')} onClick={() => setAdding(true)}><Plus size={21} strokeWidth={2.4} /></IconButton>}
        info={list.length ? t('wallet.tapToShow') : undefined}
      />
      <div ref={box} className="w-full">
        {cards.isLoading ? (
          <div className="skeleton mx-auto rounded-[18px]" style={{ width, height: cardH }} />
        ) : !list.length ? (
          <Empty icon={<WalletCards size={28} />} title={t('wallet.empty')} hint={t('wallet.emptyHint')}
            action={<PrimaryButton onClick={() => setAdding(true)}><ScanLine size={19} />{t('wallet.scan')}</PrimaryButton>} />
        ) : (
          // Bottom edge clips the piled cards to slivers (like Wallet); shadows still spill out on the other sides.
          <motion.div className="relative mx-auto" style={{ width, clipPath: 'inset(-40px -40px 0 -40px)' }} initial={false} animate={{ height }} transition={layoutSpring}>
            {list.map((c, i) => {
              const p = pos(c);
              return (
                <motion.button
                  key={c.id}
                  className="absolute left-0 top-0 w-full origin-top overflow-hidden rounded-[16px] text-left shadow-[0_-1px_0_rgb(255_255_255/0.12)_inset,0_8px_24px_rgb(0_0_0/0.18)]"
                  style={{ height: cardH, zIndex: sel?.id === c.id ? 50 : i + 1 }}
                  initial={false}
                  animate={{ y: p.y, scale: p.scale, opacity: p.opacity }}
                  transition={layoutSpring}
                  whileTap={{ scale: p.scale * 0.985 }}
                  onClick={() => setSelected(selected === c.id ? null : c.id)}
                  aria-label={c.label ?? c.chain}
                >
                  <CardArt chain={c.chain} label={c.label} number={c.number} />
                </motion.button>
              );
            })}

            <AnimatePresence>
              {sel && (
                <motion.div
                  key={sel.id}
                  className="absolute inset-x-0 z-40"
                  style={{ top: cardH + 16 }}
                  initial={{ opacity: 0, y: -12, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.32, ease: EASE_OUT, delay: 0.06 } }}
                  exit={{ opacity: 0, y: -8, filter: 'blur(3px)', transition: { duration: 0.15 } }}
                >
                  <div className="rounded-[18px] bg-white p-4 text-black shadow-[0_6px_24px_rgb(0_0_0/0.12)]" style={{ height: panelH }}>
                    <button onClick={() => setBright(sel)} className="block w-full" aria-label={t('wallet.bright')}>
                      <Barcode value={sel.number} format={sel.format} height={96} />
                    </button>
                    <div className="mt-2 text-center font-mono text-[15px] tracking-[0.18em] text-black/80">{sel.number}</div>
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => setBright(sel)} className="pressable flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-black text-[14px] font-semibold text-white">
                        <Sun size={16} />{t('wallet.bright')}
                      </button>
                      <HoldButton onConfirm={() => del.mutate(sel.id)} holdDuration={1200} variant="danger" aria-label={t('wallet.delete')} className="h-10 !min-w-10 !rounded-[12px] !px-3">
                        <Trash2 size={16} />
                      </HoldButton>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      <AddCardSheet open={adding} onClose={() => setAdding(false)} onSaved={(id) => { setAdding(false); setSelected(id); }} />
      <BrightMode card={bright} onClose={() => setBright(null)} />
    </div>
  );
}

/**
 * Full-brightness barcode. The web can't set screen brightness (the Expo app will, via expo-brightness):
 * this fills the screen with white, goes fullscreen where allowed, keeps the screen awake, and turns
 * 1-D barcodes sideways on narrow phones so the bars are as wide as possible.
 */
function BrightMode({ card, onClose }: { card: Card | null; onClose: () => void }) {
  const { t } = useI18n();
  useEffect(() => {
    if (!card) return;
    let lock: { release: () => Promise<void> } | null = null;
    (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock
      ?.request('screen').then((l) => (lock = l)).catch(() => {});
    document.documentElement.requestFullscreen?.().catch(() => {});
    const meta = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
    const prev = [...meta].map((m) => m.content);
    meta.forEach((m) => (m.content = '#ffffff'));
    return () => {
      lock?.release().catch(() => {});
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      meta.forEach((m, i) => (m.content = prev[i]));
    };
  }, [card]);

  const oneD = card && !['qrcode', 'pdf417', 'datamatrix', 'azteccode'].includes(card.format);
  return createPortal(
    <AnimatePresence>
      {card && (
        <motion.div
          className="bright-mode fixed inset-0 z-[60] flex flex-col items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.25, ease: EASE_OUT } }}
          exit={{ opacity: 0, transition: { duration: 0.18 } }}
          onClick={onClose}
        >
          <motion.div
            className={oneD ? 'w-[86vh] max-w-[720px] rotate-90 sm:rotate-0 sm:w-[86vw]' : 'w-[78vw] max-w-[420px]'}
            initial={{ scale: 0.94 }}
            animate={{ scale: 1, transition: { type: 'spring', duration: 0.45, bounce: 0.15 } }}
          >
            <Barcode value={card.number} format={card.format} height={150} />
            <div className="mt-3 text-center font-mono text-[18px] tracking-[0.2em]">{card.number}</div>
          </motion.div>
          <p className="absolute bottom-[calc(24px+env(safe-area-inset-bottom))] text-[13px] text-black/50">{t('wallet.brightHint')}</p>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

const CARD_CHAINS = ['ab', 'sklavenitis', 'masoutis', 'mymarket', 'galaxias', 'kritikos', 'thanopoulos', 'xalkiadakis', 'synka', 'bazaar', 'lidl', 'marketin', 'other'];

function AddCardSheet({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: (id: number) => void }) {
  const { t } = useI18n();
  const { map } = useChains();
  const qc = useQueryClient();
  const [mode, setMode] = useState<'scan' | 'form'>('scan');
  const [number, setNumber] = useState('');
  const [format, setFormat] = useState('code128');
  const [chain, setChain] = useState<string | null>(null);
  const [detected, setDetected] = useState<string | null>(null);
  const [label, setLabel] = useState('');

  useEffect(() => {
    if (open) { setMode('scan'); setNumber(''); setFormat('code128'); setChain(null); setDetected(null); setLabel(''); }
  }, [open]);

  const detect = useCallback(async (num: string) => {
    if (num.replace(/\s/g, '').length < 6) return;
    try {
      const r = await api.post<{ chain: string | null }>('/cards/detect', { number: num });
      if (r.chain) { setDetected(r.chain); setChain((c) => c ?? r.chain); }
    } catch { /* ignore */ }
  }, []);

  const onScan = useCallback((r: ScanResult) => {
    setNumber(r.rawValue);
    setFormat(DETECTOR_TO_BWIP[r.format] ?? 'code128');
    setMode('form');
    detect(r.rawValue);
  }, [detect]);

  const save = useMutation({
    mutationFn: () => api.post<Card>('/cards', { chain: chain ?? 'other', number: number.trim(), format, label: label.trim() || null }),
    onSuccess: (c) => { qc.invalidateQueries({ queryKey: ['cards'] }); onSaved(c.id); },
    onError: (e) => toast.error((e as Error).message),
  });

  const formats = useMemo(() => Object.keys(DETECTOR_TO_BWIP), []);
  return (
    <Sheet open={open} onClose={onClose} title={t('wallet.add')} size="full">
      <AnimatePresence mode="wait" initial={false}>
        {mode === 'scan' ? (
          <motion.div key="scan" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            <Scanner onResult={onScan} formats={formats} hint={t('wallet.scanHint')} />
            <button onClick={() => setMode('form')} className="pressable mx-auto mt-4 flex h-11 items-center gap-2 rounded-full px-4 text-[15px] font-semibold text-accent">
              <Keyboard size={18} />{t('wallet.manual')}
            </button>
          </motion.div>
        ) : (
          <motion.div key="form" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22, ease: EASE_OUT }} className="space-y-5">
            {/* Live preview */}
            <div className="mx-auto w-full max-w-[340px] overflow-hidden rounded-[16px] shadow-[0_10px_30px_rgb(0_0_0/0.18)]" style={{ aspectRatio: '1.586' }}>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div key={chain ?? 'none'} className="size-full" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease: EASE_OUT }}>
                  <CardArt chain={chain ?? 'other'} label={label || null} number={number} />
                </motion.div>
              </AnimatePresence>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-[13px] font-semibold text-muted">{t('wallet.number')}</span>
              <input value={number} onChange={(e) => setNumber(e.target.value)} onBlur={() => detect(number)} inputMode="text" autoCapitalize="none" autoCorrect="off"
                className="h-12 w-full rounded-[12px] bg-card-2 px-4 font-mono tracking-wider outline-none focus:ring-2 focus:ring-accent-fill/40" />
            </label>

            <div>
              <div className="mb-1.5 flex items-center gap-2 text-[13px] font-semibold text-muted">
                {t('wallet.store')}
                {detected && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11.5px] text-accent">{t('wallet.detected')}: {map[detected]?.name}</span>}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {CARD_CHAINS.map((c) => (
                  <button key={c} onClick={() => setChain(c)}
                    className={`pressable relative overflow-hidden rounded-[10px] transition-shadow duration-150 ${chain === c ? 'ring-[2.5px] ring-accent-fill ring-offset-2 ring-offset-[var(--card)]' : ''}`}
                    style={{ aspectRatio: '1.586' }} aria-label={map[c]?.name ?? c}>
                    <CardArt chain={c} />
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-semibold text-muted">{t('wallet.label')}</span>
                <input value={label} onChange={(e) => setLabel(e.target.value)} className="h-12 w-full rounded-[12px] bg-card-2 px-4 outline-none focus:ring-2 focus:ring-accent-fill/40" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-semibold text-muted">{t('wallet.format')}</span>
                <select value={format} onChange={(e) => setFormat(e.target.value)} className="h-12 w-full rounded-[12px] bg-card-2 px-3 outline-none">
                  {Object.entries(FORMAT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
            </div>

            {number.trim() && (
              <div className="rounded-[14px] bg-white p-3"><Barcode value={number.trim()} format={format} height={64} /></div>
            )}

            <PrimaryButton className="w-full" disabled={!number.trim() || !chain || save.isPending} onClick={() => save.mutate()}>
              {t('wallet.save')}
            </PrimaryButton>
          </motion.div>
        )}
      </AnimatePresence>
    </Sheet>
  );
}
