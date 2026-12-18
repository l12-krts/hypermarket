import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { ScanBarcode, Search, Settings2, Sparkles, X, Clock, RefreshCw, PackageSearch } from 'lucide-react';
import { api, type Product } from '../lib/api';
import { useDeals, useMe, useOffers, useSearch, useStatus } from '../lib/queries';
import { useI18n } from '../lib/i18n';
import { timeAgo, eur } from '../lib/format';
import { ProductRow } from '../components/ProductRow';
import { useOpenProduct } from '../components/ProductSheet';
import { Sheet } from '../components/Sheet';
import { Scanner, type ScanResult } from '../components/Scanner';
import { ChainName, ChainTile, DealPill, Empty, OldPrice, ProductImage, RowSkeleton, SectionTitle } from '../components/ui';
import { EASE_OUT } from '../lib/motion';

const SUGGEST = ['γάλα', 'καφές', 'ελαιόλαδο', 'χαρτί υγείας', 'φέτα', 'απορρυπαντικό', 'αυγά', 'μακαρόνια'];

function useDebounced<T>(v: T, ms: number) {
  const [d, setD] = useState(v);
  useEffect(() => {
    const id = setTimeout(() => setD(v), ms);
    return () => clearTimeout(id);
  }, [v, ms]);
  return d;
}

function useRecent() {
  const [recent, setRecent] = useState<string[]>(() => JSON.parse(localStorage.getItem('hm.recent') ?? '[]'));
  const push = useCallback((q: string) => {
    setRecent((r) => {
      const n = [q, ...r.filter((x) => x !== q)].slice(0, 8);
      localStorage.setItem('hm.recent', JSON.stringify(n));
      return n;
    });
  }, []);
  const clear = () => { localStorage.removeItem('hm.recent'); setRecent([]); };
  return { recent, push, clear };
}

export function Home() {
  const { t, lang } = useI18n();
  const me = useMe();
  const [q, setQ] = useState(() => sessionStorage.getItem('hm.q') ?? '');
  const query = useDebounced(q.trim(), 350);
  const search = useSearch(query);
  const status = useStatus();
  const openProduct = useOpenProduct();
  const { recent, push, clear } = useRecent();
  const [scanOpen, setScanOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { sessionStorage.setItem('hm.q', q); }, [q]);
  useEffect(() => {
    if (query.length >= 2 && search.data?.results.length) push(query);
  }, [query, search.data?.results.length, push]);

  const searching = query.length >= 2;
  const results = search.data?.query === query ? search.data.results : search.data?.results ?? [];
  const live = search.data?.status === 'running';

  return (
    <div>
      <header className="flex items-center justify-between pb-1 pt-5 md:pt-2">
        <div>
          <div className="text-[13px] font-medium text-muted">{greeting(lang)}{me.data?.name ? `, ${me.data.name.split(' ')[0]}` : ''}</div>
          <h1 className="text-[30px] font-bold leading-[1.12] tracking-[-0.03em]">{t('home.title')}</h1>
        </div>
        <Link to="/settings" aria-label={t('settings.title')} className="pressable grid size-10 place-items-center overflow-hidden rounded-full bg-card shadow-[var(--shadow-card)]">
          {me.data?.picture ? <img src={me.data.picture} alt="" className="size-full object-cover" referrerPolicy="no-referrer" /> : <Settings2 size={19} />}
        </Link>
      </header>

      {/* Search: sticky under the status bar, like a native search field */}
      <div className="sticky top-0 z-30 -mx-4 bg-[var(--bg)]/90 px-4 pb-3 pt-[calc(10px+env(safe-area-inset-top,0px))] backdrop-blur-xl md:pt-3">
        <div className="flex gap-2">
          <label className="flex h-12 flex-1 items-center gap-2.5 rounded-[14px] bg-card px-3.5 shadow-[var(--shadow-card)] focus-within:ring-2 focus-within:ring-accent-fill/40">
            <Search size={19} className="shrink-0 text-subtle" />
            <input
              ref={input}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('home.search')}
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-subtle [&::-webkit-search-cancel-button]:hidden"
              onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            />
            <AnimatePresence>
              {q && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.15, ease: EASE_OUT }}
                  onClick={() => { setQ(''); input.current?.focus(); }}
                  className="grid size-6 place-items-center rounded-full bg-line-strong text-card" aria-label="clear"
                >
                  <X size={14} strokeWidth={3} />
                </motion.button>
              )}
            </AnimatePresence>
          </label>
          <button onClick={() => setScanOpen(true)} aria-label={t('home.scan')}
            className="pressable grid size-12 shrink-0 place-items-center rounded-[14px] bg-accent-fill text-accent-fg shadow-[0_6px_16px_rgb(22_163_74/0.28)]">
            <ScanBarcode size={22} />
          </button>
        </div>
        <AnimatePresence>
          {searching && (live || search.isFetching) && (
            <motion.div
              initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              className="overflow-hidden"
            >
              <div className="flex items-center gap-2 pt-2.5 text-[13px] text-muted">
                <span className="relative h-1 w-16 overflow-hidden rounded-full bg-line">
                  <motion.span className="absolute inset-y-0 w-1/2 rounded-full bg-accent-fill"
                    animate={{ x: ['-100%', '200%'] }} transition={{ duration: 1, ease: 'linear', repeat: Infinity }} />
                </span>
                {results.length ? t('search.more') : t('search.searching')}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {searching ? (
        <SearchResults results={results} loading={!search.data && search.isLoading} live={live} onOpen={openProduct} />
      ) : (
        <Discover
          recent={recent}
          onPick={(s) => setQ(s)}
          onClearRecent={clear}
          statusLine={status.data && (
            status.data.daily_running
              ? <span className="inline-flex items-center gap-1.5"><RefreshCw size={13} className="animate-spin" />{t('home.scraping')}</span>
              : <span className="inline-flex items-center gap-1.5"><Clock size={13} />
                  {status.data.last_scrape ? `${t('home.updated')} ${timeAgo(status.data.last_scrape, lang)} · ` : ''}{t('home.nextScrape')} {status.data.scrape_time}
                </span>
          )}
        />
      )}

      <ScanProductSheet open={scanOpen} onClose={() => setScanOpen(false)} onQuery={(s) => setQ(s)} />
    </div>
  );
}

function greeting(lang: 'el' | 'en') {
  const h = new Date().getHours();
  if (lang === 'en') return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  return h < 12 ? 'Καλημέρα' : 'Καλησπέρα';
}

function SearchResults({ results, loading, live, onOpen }: { results: Product[]; loading: boolean; live: boolean; onOpen: (id: number) => void }) {
  const { t } = useI18n();
  if (loading || (!results.length && live)) return <RowSkeleton />;
  if (!results.length) return <Empty icon={<PackageSearch size={28} />} title={t('search.none')} hint={t('search.noneHint')} />;
  return (
    <div className="flex flex-col gap-2">
      <div className="px-1 pb-0.5 text-[13px] text-muted"><span className="tabular">{results.length}</span> {t('search.results')}</div>
      {results.map((p, i) => <ProductRow key={p.id} p={p} onOpen={onOpen} index={i} />)}
    </div>
  );
}

function Discover({ recent, onPick, onClearRecent, statusLine }: {
  recent: string[]; onPick: (q: string) => void; onClearRecent: () => void; statusLine: React.ReactNode;
}) {
  const { t } = useI18n();
  const offers = useOffers(null, null);
  const deals = useDeals(null, 0);
  const openProduct = useOpenProduct();
  const top = useMemo(() => (offers.data ?? []).filter((o) => o.old_price).slice(0, 14), [offers.data]);
  const bonus = useMemo(() => (deals.data ?? []).filter((d) => d.active).slice(0, 12), [deals.data]);

  return (
    <div>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pt-1">
        {(recent.length ? recent : SUGGEST).map((s) => (
          <button key={s} onClick={() => onPick(s)}
            className="pressable inline-flex shrink-0 items-center gap-1.5 rounded-full bg-card px-3.5 py-2 text-[14px] font-medium shadow-[var(--shadow-card)]">
            {recent.length ? <Clock size={13} className="text-subtle" /> : <Search size={13} className="text-subtle" />}{s}
          </button>
        ))}
        {recent.length > 0 && (
          <button onClick={onClearRecent} aria-label="clear" className="pressable grid size-9 shrink-0 place-items-center rounded-full text-subtle"><X size={16} /></button>
        )}
      </div>

      <SectionTitle action={<Link to="/deals" className="text-[15px] font-medium text-accent">{t('home.seeAll')}</Link>}>{t('home.topDeals')}</SectionTitle>
      <div className="rail no-scrollbar -mx-4 gap-3 px-4 pb-1">
        {offers.isLoading && Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-[214px] w-[156px] shrink-0 rounded-[18px]" />)}
        {top.map((o, i) => (
          <button key={o.id} onClick={() => openProduct(o.product.id)}
            className="enter pressable surface flex w-[156px] shrink-0 flex-col p-3 text-left" style={{ ['--i' as string]: i }}>
            <div className="relative">
              <ProductImage src={o.product.image} alt={o.product.name} size={132} />
              <span className="absolute left-1.5 top-1.5"><DealPill l={o} compact solid /></span>
            </div>
            <div className="mt-2.5 line-clamp-2 min-h-[2.5em] text-[13.5px] font-medium leading-[1.25]">{o.product.name}</div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="tabular text-[17px] font-semibold text-accent">{eur(o.price)}</span>
              <OldPrice value={o.old_price} />
            </div>
            <span className="mt-1 flex items-center gap-1.5 text-[12px] text-muted"><ChainTile chain={o.chain} size={16} /><ChainName chain={o.chain} className="truncate" /></span>
          </button>
        ))}
      </div>

      {bonus.length > 0 && (
        <>
          <SectionTitle action={<Link to="/deals?tab=bonus" className="text-[15px] font-medium text-accent">{t('home.seeAll')}</Link>}>
            <span className="inline-flex items-center gap-2"><Sparkles size={19} className="text-points" />{t('home.bonus')}</span>
          </SectionTitle>
          <div className="flex flex-col gap-2">
            {bonus.slice(0, 5).map((d, i) => (
              <button key={d.id} onClick={() => d.product_id && openProduct(d.product_id)}
                className="enter pressable surface flex items-center gap-3 p-3 text-left" style={{ ['--i' as string]: i }}>
                <ChainTile chain={d.chain} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14.5px] font-medium">{d.title}</div>
                  <div className="mt-1"><DealPill l={{ deal_type: d.type, deal_text: d.text, price: d.price ?? 0, old_price: d.old_price, points: d.points }} /></div>
                </div>
                {d.price != null && <span className="tabular text-[15px] font-semibold">{eur(d.price)}</span>}
              </button>
            ))}
          </div>
        </>
      )}

      <p className="mt-8 text-center text-[12.5px] text-subtle">{statusLine}</p>
    </div>
  );
}

function ScanProductSheet({ open, onClose, onQuery }: { open: boolean; onClose: () => void; onQuery: (q: string) => void }) {
  const { t } = useI18n();
  const openProduct = useOpenProduct();
  const [state, setState] = useState<'scan' | 'lookup' | 'miss'>('scan');
  useEffect(() => { if (open) setState('scan'); }, [open]);

  const onResult = useCallback(async (r: ScanResult) => {
    setState('lookup');
    try {
      const res = await api.get<{ status: string; product?: Product; query?: string; results?: Product[] }>(`/products/by-ean/${encodeURIComponent(r.rawValue)}`);
      if (res.product) {
        onClose();
        openProduct(res.product.id);
      } else if (res.results?.length) {
        onClose();
        openProduct(res.results[0].id);
      } else {
        setState('miss');
        onQuery(res.query ?? r.rawValue);
        setTimeout(onClose, 900);
      }
    } catch {
      setState('miss');
      onQuery(r.rawValue);
      setTimeout(onClose, 900);
    }
  }, [onClose, onQuery, openProduct]);

  const formats = useMemo(() => ['ean_13', 'ean_8', 'upc_a', 'upc_e'], []);
  return (
    <Sheet open={open} onClose={onClose} title={t('scan.product')}>
      {state === 'scan' ? (
        <Scanner onResult={onResult} formats={formats} hint={t('scan.productHint')} />
      ) : (
        <div className="grid aspect-[4/3] place-items-center rounded-[22px] bg-card-2 text-center text-[15px] text-muted">
          <div className="flex flex-col items-center gap-3">
            <RefreshCw size={22} className={state === 'lookup' ? 'animate-spin text-accent' : 'text-accent'} />
            {state === 'lookup' ? t('scan.lookingUp') : t('scan.notFound')}
          </div>
        </div>
      )}
    </Sheet>
  );
}
