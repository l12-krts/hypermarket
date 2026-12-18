import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { BadgePercent, BookOpen, ChevronLeft, ChevronRight, ExternalLink, FileDown, Sparkles } from 'lucide-react';
import type { BonusDeal, Flyer } from '../lib/api';
import { useDeals, useFlyers, useOffers, useStatus } from '../lib/queries';
import { useI18n } from '../lib/i18n';
import { eur, shortDate } from '../lib/format';
import { PageHeader } from '../components/Shell';
import { Sheet } from '../components/Sheet';
import { useOpenProduct } from '../components/ProductSheet';
import { ChainName, ChainTile, ChainWordmark, Chip, DealPill, Empty, OldPrice, ProductImage, RowSkeleton, Segmented } from '../components/ui';

type Tab = 'offers' | 'bonus' | 'flyers';

export function Deals() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'offers';
  const setTab = (v: Tab) => setParams((p) => { const n = new URLSearchParams(p); n.set('tab', v); return n; }, { replace: true });

  return (
    <div>
      <PageHeader title={t('tab.deals')} />
      <Segmented
        id="deals"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'offers', label: t('deals.offers') },
          { value: 'bonus', label: t('deals.bonus') },
          { value: 'flyers', label: t('deals.flyers') },
        ]}
      />
      <div className="mt-4">
        {tab === 'offers' && <Offers />}
        {tab === 'bonus' && <Bonus />}
        {tab === 'flyers' && <Flyers />}
      </div>
    </div>
  );
}

function ChainFilter({ value, onChange, chains }: { value: string | null; onChange: (c: string | null) => void; chains: string[] }) {
  const { t } = useI18n();
  return (
    <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1">
      <Chip active={!value} onClick={() => onChange(null)}>{t('deals.all')}</Chip>
      {chains.map((c) => (
        <Chip key={c} active={value === c} onClick={() => onChange(value === c ? null : c)}>
          <ChainTile chain={c} size={20} /> <ChainName chain={c} />
        </Chip>
      ))}
    </div>
  );
}

const OFFER_CHAINS = ['ab', 'sklavenitis', 'masoutis', 'mymarket', 'galaxias', 'thanopoulos', 'xalkiadakis', 'synka', 'kritikos', 'lidl', 'bazaar'];

function Offers() {
  const { t } = useI18n();
  const [chain, setChain] = useState<string | null>(null);
  const [kind, setKind] = useState<string | null>(null);
  const offers = useOffers(chain, kind);
  const status = useStatus();
  const openProduct = useOpenProduct();
  return (
    <div>
      <ChainFilter value={chain} onChange={setChain} chains={OFFER_CHAINS} />
      <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4">
        {([['percent', t('deals.kind.percent')], ['multibuy', t('deals.kind.multibuy')], ['points', t('deals.kind.points')]] as const).map(([k, label]) => (
          <Chip key={k} active={kind === k} onClick={() => setKind(kind === k ? null : k)}>{label}</Chip>
        ))}
      </div>
      {offers.isLoading ? <RowSkeleton /> : !offers.data?.length ? (
        <Empty icon={<BadgePercent size={28} />} title={t('deals.empty')} hint={t('deals.emptyHint', { t: status.data?.scrape_time ?? '06:00' })} />
      ) : (
        <div className={`grid grid-cols-2 gap-2.5 transition-opacity duration-200 sm:grid-cols-3 ${offers.isPlaceholderData ? 'opacity-50' : ''}`}>
          {offers.data.map((o, i) => (
            <button key={o.id} onClick={() => openProduct(o.product.id)}
              className="enter pressable surface flex flex-col p-3 text-left" style={{ ['--i' as string]: i }}>
              <div className="relative flex justify-center">
                <ProductImage src={o.product.image} alt={o.product.name} size={118} />
                <span className="absolute left-0 top-0 max-w-full"><DealPill l={o} compact solid /></span>
              </div>
              <div className="mt-2.5 line-clamp-2 min-h-[2.5em] text-[13.5px] font-medium leading-[1.25]">{o.product.name}</div>
              <div className="mt-auto pt-1.5">
                <div className="flex items-baseline gap-1.5">
                  <span className="tabular text-[17px] font-semibold text-accent">{eur(o.price)}</span>
                  <OldPrice value={o.old_price} />
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted"><ChainTile chain={o.chain} size={16} /><ChainName chain={o.chain} className="truncate" /></div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Bonus() {
  const { t, lang } = useI18n();
  const [chain, setChain] = useState<string | null>(null);
  const [weeks, setWeeks] = useState(0);
  const deals = useDeals(chain, weeks);
  const openProduct = useOpenProduct();
  const groups = useMemo(() => {
    const g: Record<string, BonusDeal[]> = {};
    for (const d of deals.data ?? []) (g[d.chain] ??= []).push(d);
    return Object.entries(g).sort((a, b) => b[1].length - a[1].length);
  }, [deals.data]);

  const weekLabel = weeks === 0 ? t('deals.thisWeek') : weeks === 1 ? t('deals.lastWeek') : t('deals.weeksAgo', { n: weeks });
  return (
    <div>
      <div className="mb-3 flex items-center justify-between rounded-[14px] bg-card p-1.5 shadow-[var(--shadow-card)]">
        <button onClick={() => setWeeks(weeks + 1)} disabled={weeks >= 26} className="pressable grid size-9 place-items-center rounded-[10px] disabled:opacity-30" aria-label="previous week"><ChevronLeft size={20} /></button>
        <div className="text-center">
          <div className="text-[15px] font-semibold">{weekLabel}</div>
        </div>
        <button onClick={() => setWeeks(Math.max(0, weeks - 1))} disabled={weeks === 0} className="pressable grid size-9 place-items-center rounded-[10px] disabled:opacity-30" aria-label="next week"><ChevronRight size={20} /></button>
      </div>
      <ChainFilter value={chain} onChange={setChain} chains={['ab', 'galaxias', 'masoutis', 'mymarket', 'thanopoulos', 'xalkiadakis', 'synka', 'sklavenitis']} />
      {deals.isLoading ? <RowSkeleton /> : !groups.length ? (
        <Empty icon={<Sparkles size={28} />} title={t('deals.empty')} />
      ) : (
        <div className={`space-y-6 transition-opacity duration-200 ${deals.isPlaceholderData ? 'opacity-50' : ''}`}>
          {groups.map(([c, ds]) => (
            <section key={c}>
              <div className="mb-2 flex items-center gap-2.5 px-1">
                <span className="inline-flex h-9 items-center rounded-[10px] bg-white px-2.5 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)]"><ChainWordmark chain={c} height={22} /></span>
                <span className="tabular ml-auto text-[13px] text-muted">{ds.length}</span>
              </div>
              <div className="overflow-hidden rounded-[18px] bg-card shadow-[var(--shadow-card)]">
                {ds.map((d, i) => (
                  <button key={d.id} onClick={() => d.product_id && openProduct(d.product_id)}
                    className={`enter flex w-full items-center gap-3 px-3 py-2.5 text-left active:bg-card-2 ${i ? 'border-t border-line' : ''} ${d.active ? '' : 'opacity-60'}`}
                    style={{ ['--i' as string]: i }}>
                    <ProductImage src={d.image} alt={d.title} size={48} />
                    <div className="min-w-0 flex-1">
                      <div className="line-clamp-2 text-[14px] font-medium leading-tight">{d.title}</div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <PointsBadge d={d} />
                        {!d.active && <span className="text-[11.5px] text-subtle">{t('deals.ended')} {shortDate(d.last_seen, lang)}</span>}
                      </div>
                    </div>
                    {d.price != null && <span className="tabular shrink-0 text-[15px] font-semibold">{eur(d.price)}</span>}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

/** "Spend 8€ → +100 points" reads better as two parts than the store's raw text. */
function PointsBadge({ d }: { d: BonusDeal }) {
  const { t } = useI18n();
  if (d.type === 'spend_get' && d.spend_threshold && (d.points || d.points_value)) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-points-soft px-2 py-[3px] text-[11.5px] font-semibold text-points">
        <Sparkles size={12} strokeWidth={2.5} />
        {t('deals.spend', { v: eur(d.spend_threshold, 0) })} → {d.points ? t('deals.get', { n: d.points }) : t('deals.getEur', { v: eur(d.points_value) })}
      </span>
    );
  }
  return <DealPill l={{ deal_type: d.type, deal_text: d.text, price: d.price ?? 0, old_price: d.old_price, points: d.points }} />;
}

function Flyers() {
  const { t, lang } = useI18n();
  const [archive, setArchive] = useState(false);
  const flyers = useFlyers(archive);
  const [open, setOpen] = useState<Flyer | null>(null);
  return (
    <div>
      <div className="mb-3 flex gap-2">
        <Chip active={!archive} onClick={() => setArchive(false)}>{t('flyers.current')}</Chip>
        <Chip active={archive} onClick={() => setArchive(true)}>{t('flyers.archive')}</Chip>
      </div>
      {flyers.isLoading ? (
        <div className="grid grid-cols-2 gap-3">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton aspect-[3/4] rounded-[18px]" />)}</div>
      ) : !flyers.data?.length ? (
        <Empty icon={<BookOpen size={28} />} title={t('flyers.empty')} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {flyers.data.map((f, i) => (
            <button key={f.id} onClick={() => setOpen(f)} className="enter pressable text-left" style={{ ['--i' as string]: i }}>
              <div className="relative aspect-[3/4] overflow-hidden rounded-[16px] bg-card shadow-[var(--shadow-card)]">
                {f.cover ? <img src={f.cover} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover object-top" /> : (
                  <div className="grid size-full place-items-center"><BookOpen className="text-subtle" /></div>
                )}
                <span className="absolute left-2 top-2"><ChainTile chain={f.chain} size={28} /></span>
              </div>
              <div className="mt-2 line-clamp-2 px-0.5 text-[13.5px] font-medium leading-tight">{f.title}</div>
              <div className="px-0.5 text-[12px] text-muted">{f.chain_name} · {shortDate(f.first_seen, lang)}</div>
            </button>
          ))}
        </div>
      )}
      <Sheet open={!!open} onClose={() => setOpen(null)} size="full" dark title={open && <span className="flex items-center gap-2"><ChainTile chain={open.chain} size={24} /><span className="truncate">{open.title}</span></span>}>
        {open && <FlyerViewer f={open} />}
      </Sheet>
    </div>
  );
}

/** Page images when we have them (swipe, native scroll-snap); otherwise the chain's own embeddable viewer. */
function FlyerViewer({ f }: { f: Flyer }) {
  const { t } = useI18n();
  const [page, setPage] = useState(0);
  const multi = f.pages.length > 1;
  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex gap-2">
        {f.pdf_url && <a href={f.pdf_url} target="_blank" rel="noreferrer" className="pressable inline-flex h-9 items-center gap-1.5 rounded-full bg-white/12 px-3.5 text-[13.5px] font-semibold"><FileDown size={15} />{t('flyers.pdf')}</a>}
        <a href={f.url} target="_blank" rel="noreferrer" className="pressable inline-flex h-9 items-center gap-1.5 rounded-full bg-white/12 px-3.5 text-[13.5px] font-semibold"><ExternalLink size={15} />{t('flyers.open')}</a>
        {multi && <span className="tabular ml-auto self-center text-[13px] text-white/60">{page + 1} / {f.pages.length}</span>}
      </div>
      {multi ? (
        <div
          className="rail no-scrollbar -mx-5 min-h-0 flex-1 gap-3 px-5"
          onScroll={(e) => {
            const el = e.currentTarget;
            setPage(Math.round(el.scrollLeft / (el.firstElementChild as HTMLElement).offsetWidth));
          }}
        >
          {f.pages.map((src, i) => (
            <div key={src} className="flex h-full w-full shrink-0 items-start justify-center">
              <img src={src} alt={`${i + 1}`} loading={i < 2 ? 'eager' : 'lazy'} referrerPolicy="no-referrer" className="max-h-full w-full rounded-[10px] object-contain" />
            </div>
          ))}
        </div>
      ) : f.embed_url ? (
        <iframe src={f.embed_url} title={f.title} className="min-h-[60dvh] w-full flex-1 rounded-[12px] bg-white" allow="fullscreen" />
      ) : f.cover ? (
        <img src={f.cover} alt="" className="w-full rounded-[10px]" referrerPolicy="no-referrer" />
      ) : null}
    </div>
  );
}
