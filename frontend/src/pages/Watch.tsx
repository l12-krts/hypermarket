import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Switch, toast } from 'krts.ui';
import { Bell, BellOff, BellRing, Share, Trash2, Inbox } from 'lucide-react';
import { api, type WatchItem } from '../lib/api';
import { useNotifications, useWatchlist, useWatchToggle } from '../lib/queries';
import { useI18n } from '../lib/i18n';
import { eur, timeAgo } from '../lib/format';
import { enablePush, pushState, type PushState } from '../lib/push';
import { PageHeader } from '../components/Shell';
import { useOpenProduct } from '../components/ProductSheet';
import { ChainName, DealPill, Empty, InfoTip, Price, ProductImage, RowSkeleton, Segmented } from '../components/ui';
import { EASE_OUT, layoutSpring } from '../lib/motion';

export function Watch() {
  const { t } = useI18n();
  const [tab, setTab] = useState<'items' | 'inbox'>('items');
  const notices = useNotifications();
  const unread = notices.data?.filter((n) => !n.read).length ?? 0;
  const qc = useQueryClient();

  useEffect(() => {
    if (tab === 'inbox' && unread) api.post('/notifications/read').then(() => qc.invalidateQueries({ queryKey: ['notifications'] }));
  }, [tab, unread, qc]);

  return (
    <div>
      <PageHeader title={t('watch.title')} />
      <PushCard />
      <div className="my-4">
        <Segmented id="watch" value={tab} onChange={setTab} options={[
          { value: 'items', label: t('watch.title') },
          { value: 'inbox', label: <span className="inline-flex items-center gap-1.5">{t('watch.inbox')}{unread > 0 && <span className="tabular rounded-full bg-[#ff3b30] px-1.5 text-[11px] text-white">{unread}</span>}</span> },
        ]} />
      </div>
      {tab === 'items' ? <Items /> : <InboxList />}
    </div>
  );
}

function PushCard() {
  const { t } = useI18n();
  const [state, setState] = useState<PushState | null>(null);
  useEffect(() => { pushState().then(setState); }, []);
  if (!state || state === 'unsupported') return null;
  if (state === 'on') {
    return (
      <div className="flex items-center gap-2 px-1 text-[13.5px] text-muted">
        <BellRing size={15} className="text-accent" />{t('watch.pushOn')}
        <button className="ml-auto font-semibold text-accent" onClick={() => api.post('/push/test').then(() => toast.success('✓'))}>{t('watch.test')}</button>
      </div>
    );
  }
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE_OUT }}
      className="surface flex items-center gap-3 p-4">
      <div className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-accent-soft text-accent">
        {state === 'denied' ? <BellOff size={20} /> : state === 'ios-needs-install' ? <Share size={20} /> : <Bell size={20} />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1 text-[15px] font-semibold">
          {t('watch.enablePush')}
          <InfoTip>{state === 'ios-needs-install' ? t('watch.pushIos') : state === 'denied' ? t('watch.pushDenied') : t('watch.emptyHint')}</InfoTip>
        </div>
        {state === 'off' && (
          <button onClick={async () => setState(await enablePush().catch(() => 'off' as PushState))}
            className="pressable mt-3 h-10 rounded-[12px] bg-accent-fill px-4 text-[14.5px] font-semibold text-accent-fg">
            {t('watch.enablePush')}
          </button>
        )}
      </div>
    </motion.div>
  );
}

function Items() {
  const { t } = useI18n();
  const watch = useWatchlist();
  if (watch.isLoading) return <RowSkeleton n={3} />;
  if (!watch.data?.length) return <Empty icon={<Bell size={28} />} title={t('watch.empty')} hint={t('watch.emptyHint')} />;
  return (
    <motion.div layout className="flex flex-col gap-2.5">
      <AnimatePresence initial={false}>
        {watch.data.map((w) => <WatchRow key={w.id} w={w} />)}
      </AnimatePresence>
    </motion.div>
  );
}

function WatchRow({ w }: { w: WatchItem }) {
  const { t } = useI18n();
  const openProduct = useOpenProduct();
  const { remove } = useWatchToggle();
  const qc = useQueryClient();
  const [target, setTarget] = useState(w.target_price?.toString().replace('.', ',') ?? '');
  const save = useMutation({
    mutationFn: (body: Partial<WatchItem>) => api.post('/watchlist', {
      product_id: w.product.id, target_price: w.target_price, notify_sale: w.notify_sale, notify_points: w.notify_points, ...body,
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['watchlist'] }),
  });
  const p = w.product;
  const deal = p.listings.find((l) => !l.stale && l.on_offer && (l.deal_text || l.old_price));
  return (
    <motion.div
      layout
      transition={layoutSpring}
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.18 } }}
      className="surface overflow-hidden"
    >
      <button className="flex w-full items-center gap-3 p-3 text-left" onClick={() => openProduct(p.id)}>
        <ProductImage src={p.image} alt={p.name} size={52} />
        <div className="min-w-0 flex-1">
          <div className="line-clamp-2 text-[15px] font-medium leading-tight">{p.name}</div>
          <div className="mt-1.5 flex items-center gap-2">
            {deal ? <DealPill l={deal} compact /> : <ChainName chain={p.best_chain ?? ''} className="text-[12.5px] text-muted" />}
          </div>
        </div>
        <Price value={p.best_price} className={deal ? 'text-accent' : ''} />
      </button>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line bg-card-2 px-3 py-2.5 text-[13.5px]">
        <Switch size="sm" isSelected={w.notify_sale} onChange={(v) => save.mutate({ notify_sale: v })}>{t('watch.sale')}</Switch>
        <Switch size="sm" isSelected={w.notify_points} onChange={(v) => save.mutate({ notify_points: v })}>{t('watch.points')}</Switch>
        <label className="flex items-center gap-1.5 text-muted">
          {t('watch.target')}
          <input
            value={target}
            inputMode="decimal"
            placeholder={p.best_price ? eur(p.best_price) : '€'}
            onChange={(e) => setTarget(e.target.value)}
            onBlur={() => {
              const v = parseFloat(target.replace(',', '.'));
              save.mutate({ target_price: Number.isFinite(v) ? v : null });
            }}
            className="tabular h-8 w-[76px] rounded-[8px] bg-card px-2 text-fg outline-none focus:ring-2 focus:ring-accent-fill/40"
          />
        </label>
        <button onClick={() => remove.mutate(w.id)} aria-label={t('watch.remove')} className="pressable ml-auto grid size-8 place-items-center rounded-full text-subtle">
          <Trash2 size={16} />
        </button>
      </div>
    </motion.div>
  );
}

function InboxList() {
  const { t, lang } = useI18n();
  const notices = useNotifications();
  const openProduct = useOpenProduct();
  if (notices.isLoading) return <RowSkeleton n={3} />;
  if (!notices.data?.length) return <Empty icon={<Inbox size={28} />} title={t('watch.noNotices')} />;
  return (
    <div className="overflow-hidden rounded-[18px] bg-card shadow-[var(--shadow-card)]">
      {notices.data.map((n, i) => {
        const pid = n.url?.match(/\/product\/(\d+)/)?.[1];
        return (
          <button key={n.id} onClick={() => pid && openProduct(Number(pid))}
            className={`enter flex w-full gap-3 px-4 py-3 text-left active:bg-card-2 ${i ? 'border-t border-line' : ''}`} style={{ ['--i' as string]: i }}>
            <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read ? 'bg-transparent' : 'bg-accent-fill'}`} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-[15px] font-semibold">{n.title}</span>
                <span className="shrink-0 text-[12px] text-subtle">{timeAgo(n.created_at, lang)}</span>
              </div>
              <p className="mt-0.5 whitespace-pre-line text-[13.5px] leading-snug text-muted">{n.body}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
