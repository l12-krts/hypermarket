import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, BellRing, ExternalLink, ListPlus, Check, ChevronLeft } from 'lucide-react';
import { toast } from 'krts.ui';
import { Sheet } from './Sheet';
import { PriceChart } from './PriceChart';
import { ChainName, ChainTile, DealPill, OldPrice, Price, ProductImage } from './ui';
import { useAddToList, useProduct, useWatchlist, useWatchToggle } from '../lib/queries';
import { useI18n } from '../lib/i18n';
import { eur, unitLabel } from '../lib/format';
import { EASE_DRAWER, EASE_OUT, popSpring } from '../lib/motion';

const Ctx = createContext<(id: number) => void>(() => {});
export const useOpenProduct = () => useContext(Ctx);

function useWide() {
  const q = '(min-width: 768px)';
  const [wide, setWide] = useState(() => matchMedia(q).matches);
  useEffect(() => {
    const m = matchMedia(q);
    const on = () => setWide(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return wide;
}

/**
 * Product page. Phones: a sheet over the current screen (drag down to dismiss). Desktop: a full-screen page
 * that pushes in from the right with a back button. Either way ?p=<id> keeps it linkable (notifications).
 */
export function ProductSheetProvider({ children }: { children: ReactNode }) {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const wide = useWide();
  const id = params.get('p') ? Number(params.get('p')) : null;
  const open = useCallback((pid: number) => {
    setParams((p) => { const n = new URLSearchParams(p); n.set('p', String(pid)); return n; }, { state: { inApp: true } });
  }, [setParams]);
  const close = useCallback(() => {
    // Opened from inside the app → real history back (so the browser's back button agrees); deep link → drop ?p.
    if ((location.state as { inApp?: boolean } | null)?.inApp) navigate(-1);
    else setParams((p) => { const n = new URLSearchParams(p); n.delete('p'); return n; }, { replace: true });
  }, [location.state, navigate, setParams]);
  return (
    <Ctx.Provider value={open}>
      {children}
      {wide ? (
        <ProductPage id={id} onBack={close} />
      ) : (
        <Sheet open={id != null} onClose={close} size="full">
          {id != null && <ProductDetail id={id} />}
        </Sheet>
      )}
    </Ctx.Provider>
  );
}

function ProductPage({ id, onBack }: { id: number | null; onBack: () => void }) {
  const { t } = useI18n();
  useEffect(() => {
    if (id == null) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onBack();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [id, onBack]);
  return createPortal(
    <AnimatePresence>
      {id != null && (
        <motion.div
          key="product-page"
          className="fixed inset-y-0 left-[232px] right-0 z-50 overflow-y-auto overscroll-contain bg-[var(--bg)]"
          initial={{ x: '6%', opacity: 0 }}
          animate={{ x: 0, opacity: 1, transition: { duration: 0.32, ease: EASE_DRAWER } }}
          exit={{ x: '4%', opacity: 0, transition: { duration: 0.18, ease: EASE_OUT } }}
        >
          <div className="bar-blur sticky top-0 z-10 border-b border-line">
            <div className="mx-auto flex h-14 max-w-[1080px] items-center px-6">
              <button onClick={onBack} className="pressable -ml-2 inline-flex h-10 items-center gap-1 rounded-full pl-1.5 pr-3.5 text-[15.5px] font-semibold text-accent hover:bg-card">
                <ChevronLeft size={22} strokeWidth={2.4} />{t('common.back')}
              </button>
            </div>
          </div>
          <div className="mx-auto max-w-[1080px] px-6 pb-16 pt-6">
            <ProductDetail id={id} wide />
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function ProductDetail({ id, wide }: { id: number; wide?: boolean }) {
  const { t, lang } = useI18n();
  const { data: p, isLoading } = useProduct(id);
  const watch = useWatchlist();
  const { add, remove } = useWatchToggle();
  const addToList = useAddToList();
  const watchItem = watch.data?.find((w) => w.product.id === id);

  const listings = useMemo(() => {
    const ls = p?.listings ?? [];
    return [...ls].sort((a, b) => Number(a.stale) - Number(b.stale) || a.price - b.price);
  }, [p]);
  const fresh = listings.filter((l) => !l.stale);
  const cheapest = fresh[0] ?? listings[0];
  const priciest = fresh.length > 1 ? fresh[fresh.length - 1] : null;

  if (isLoading || !p) {
    return (
      <div className="space-y-4 pt-2">
        <div className="flex gap-4"><div className="skeleton size-24 rounded-[16px]" /><div className="flex-1 space-y-2"><div className="skeleton h-5 w-4/5" /><div className="skeleton h-4 w-1/2" /></div></div>
        <div className="skeleton h-40 w-full" />
      </div>
    );
  }

  const top = (
    <>
      <div className="flex gap-4 pt-1">
        <ProductImage src={p.image} alt={p.name} size={wide ? 140 : 96} />
        <div className="min-w-0 flex-1">
          <h1 className={`${wide ? "text-[26px]" : "text-[19px]"} font-semibold leading-[1.22] tracking-[-0.015em]`}>{p.name}</h1>
          <div className="mt-2 flex items-baseline gap-2">
            <Price value={cheapest?.price} size="xl" className="text-accent" />
          </div>
          {cheapest && <div className="text-[13px] text-muted"><ChainName chain={cheapest.chain} />{priciest && priciest.price - cheapest.price >= 0.05 && <> · {t('product.save', { v: eur(priciest.price - cheapest.price) })}</>}</div>}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <button
          onClick={() => (watchItem ? remove.mutate(watchItem.id) : add.mutate(p.id))}
          className={`pressable flex h-12 items-center justify-center gap-2 rounded-[14px] text-[15px] font-semibold transition-colors duration-200 ${
            watchItem ? 'bg-accent-soft text-accent' : 'bg-card-2 text-fg shadow-[inset_0_0_0_1px_var(--line)]'
          }`}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={watchItem ? 'on' : 'off'} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={popSpring}>
              {watchItem ? <BellRing size={18} /> : <Bell size={18} />}
            </motion.span>
          </AnimatePresence>
          {watchItem ? t('product.watching') : t('product.watch')}
        </button>
        <button
          onClick={() => addToList.mutate({ product_id: p.id }, { onSuccess: () => toast.success(t('product.added')) })}
          className="pressable flex h-12 items-center justify-center gap-2 rounded-[14px] bg-accent-fill text-[15px] font-semibold text-accent-fg"
        >
          {addToList.isSuccess ? <Check size={18} /> : <ListPlus size={18} />} {t('product.addList')}
        </button>
      </div>

    </>
  );
  const prices = (
    <>
      <h2 className={`mb-2 ${wide ? "mt-0" : "mt-7"} text-[13px] font-semibold uppercase tracking-[0.04em] text-muted`}>{t('product.prices')}</h2>
      <div className="overflow-hidden rounded-[16px] bg-card-2">
        {listings.map((l, i) => (
          <a
            key={l.id}
            href={l.url ?? undefined}
            target="_blank"
            rel="noreferrer"
            className={`enter flex items-center gap-3 px-3.5 py-3 ${i ? 'border-t border-line' : ''} ${l.stale ? 'opacity-55' : ''}`}
            style={{ ['--i' as string]: i }}
          >
            <ChainTile chain={l.chain} size={34} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <ChainName chain={l.chain} className="truncate text-[15px] font-medium" />
                {l === cheapest && fresh.length > 1 && (
                  <span className="rounded-full bg-accent-fill px-1.5 py-[2px] text-[10.5px] font-bold uppercase tracking-wide text-accent-fg">{t('product.cheapest')}</span>
                )}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-muted">
                {l.unit_price != null && <span className="tabular">{eur(l.unit_price, l.unit_price < 0.1 ? 3 : 2)}/{unitLabel(l.unit, lang)}</span>}
                {l.stale && <span>{t('product.stale')}</span>}
                {(l.deal_text || l.old_price) && <DealPill l={l} compact />}
              </div>
            </div>
            <div className="flex flex-col items-end">
              <span className="tabular text-[16px] font-semibold">{eur(l.price)}</span>
              <OldPrice value={l.old_price} />
            </div>
            {l.url && <ExternalLink size={15} className="shrink-0 text-subtle" />}
          </a>
        ))}
      </div>

    </>
  );
  const history = (
    <>
      <h2 className="mb-3 mt-7 text-[13px] font-semibold uppercase tracking-[0.04em] text-muted">{t('product.history')}</h2>
      <PriceChart history={p.history ?? {}} />
      {p.ean && <p className="mt-6 text-center text-[12px] text-subtle">EAN {p.ean}</p>}
    </>
  );

  if (wide) {
    return (
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-start gap-10">
        <div className="space-y-2">{top}{history}</div>
        <div>{prices}</div>
      </div>
    );
  }
  return (
    <div className="pb-4">
      {top}
      {prices}
      {history}
    </div>
  );
}
