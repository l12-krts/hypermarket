import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ListChecks, Minus, Plus, Store, Trophy } from 'lucide-react';
import { api, type Optimization, type ShoppingList } from '../lib/api';
import { useAddToList, useLists, useSearch } from '../lib/queries';
import { useI18n } from '../lib/i18n';
import { eur } from '../lib/format';
import { PageHeader } from '../components/Shell';
import { useOpenProduct } from '../components/ProductSheet';
import { ChainName, ChainTile, Empty, Price, ProductImage } from '../components/ui';
import { EASE_OUT, layoutSpring } from '../lib/motion';

export function ListPage() {
  const { t } = useI18n();
  const lists = useLists();
  const list = lists.data?.[0];
  const qc = useQueryClient();
  const openProduct = useOpenProduct();
  const [text, setText] = useState('');
  const suggest = useSearch(text.trim().length >= 3 ? text.trim() : '');
  const add = useAddToList();

  const setList = (l: ShoppingList) => qc.setQueryData<ShoppingList[]>(['lists'], (old) => old?.map((x) => (x.id === l.id ? l : x)));
  const patch = useMutation({
    mutationFn: ({ id, body }: { id: number; body: Record<string, unknown> }) => api.patch<ShoppingList>(`/lists/${list!.id}/items/${id}`, body),
    onMutate: ({ id, body }) => {
      if (!list) return;
      setList({ ...list, items: list.items.map((i) => (i.id === id ? { ...i, ...body } : i)).filter((i) => i.qty > 0) });
    },
    onSuccess: (l) => { setList(l); qc.invalidateQueries({ queryKey: ['optimize'] }); },
  });
  const clearChecked = useMutation({
    mutationFn: () => api.post<ShoppingList>(`/lists/${list!.id}/clear-checked`),
    onSuccess: setList,
  });

  const opt = useQuery({
    queryKey: ['optimize', list?.id, list?.items.filter((i) => !i.checked).map((i) => `${i.id}:${i.qty}`).join(',')],
    queryFn: () => api.get<Optimization>(`/lists/${list!.id}/optimize`),
    enabled: !!list && list.items.some((i) => i.product && !i.checked),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    add.mutate({ text: text.trim(), listId: list?.id });
    setText('');
  };

  const items = list?.items ?? [];
  const open = items.filter((i) => !i.checked);
  const done = items.filter((i) => i.checked);

  return (
    <div>
      <PageHeader title={t('list.title')} subtitle={items.length ? t('list.items', { n: open.length }) : undefined} />

      <form onSubmit={submit} className="relative mb-4">
        <div className="flex h-12 items-center gap-2 rounded-[14px] bg-card px-3.5 shadow-[var(--shadow-card)] focus-within:ring-2 focus-within:ring-accent-fill/40">
          <Plus size={19} className="text-accent" />
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t('list.add')} enterKeyHint="done"
            className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-subtle" />
        </div>
        <AnimatePresence>
          {text.trim().length >= 3 && !!suggest.data?.results.length && (
            <motion.div
              initial={{ opacity: 0, y: -4, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={{ duration: 0.16, ease: EASE_OUT }}
              className="absolute inset-x-0 top-14 z-20 origin-top overflow-hidden rounded-[16px] bg-card shadow-[0_12px_40px_rgb(0_0_0/0.18)]"
            >
              {suggest.data.results.slice(0, 6).map((p) => (
                <button key={p.id} type="button" onClick={() => { add.mutate({ product_id: p.id, listId: list?.id }); setText(''); }}
                  className="flex w-full items-center gap-3 border-b border-line px-3 py-2.5 text-left last:border-0 active:bg-card-2">
                  <ProductImage src={p.image} alt="" size={36} />
                  <span className="line-clamp-1 flex-1 text-[14px]">{p.name}</span>
                  <span className="tabular text-[14px] font-semibold">{eur(p.best_price)}</span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </form>

      {!items.length ? (
        <Empty icon={<ListChecks size={28} />} title={t('list.empty')} hint={t('list.emptyHint')} />
      ) : (
        <>
          {opt.data && open.some((i) => i.product) && <Optimizer o={opt.data} />}

          <motion.ul layout className="overflow-hidden rounded-[18px] bg-card shadow-[var(--shadow-card)]">
            <AnimatePresence initial={false}>
              {[...open, ...done].map((i) => (
                <motion.li
                  key={i.id}
                  layout="position"
                  transition={layoutSpring}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0, transition: { duration: 0.2, ease: EASE_OUT } }}
                  className="border-b border-line last:border-0"
                >
                  <div className={`flex items-center gap-3 px-3 py-2.5 transition-opacity duration-200 ${i.checked ? 'opacity-45' : ''}`}>
                    <button
                      onClick={() => patch.mutate({ id: i.id, body: { checked: !i.checked } })}
                      aria-label="check"
                      className={`pressable grid size-7 shrink-0 place-items-center rounded-full transition-colors duration-150 ${i.checked ? 'bg-accent-fill text-accent-fg' : 'shadow-[inset_0_0_0_2px_var(--line-strong)]'}`}
                    >
                      <AnimatePresence>{i.checked && <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ type: 'spring', duration: 0.3, bounce: 0.3 }}><Check size={16} strokeWidth={3} /></motion.span>}</AnimatePresence>
                    </button>
                    <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => i.product && openProduct(i.product.id)}>
                      {i.product && <ProductImage src={i.product.image} alt="" size={40} />}
                      <span className="min-w-0 flex-1">
                        <span className={`line-clamp-2 text-[15px] leading-tight ${i.checked ? 'line-through' : ''}`}>{i.text}</span>
                        {i.product?.best_price != null && <span className="text-[12.5px] text-muted">{eur(i.product.best_price)} · <ChainName chain={i.product.best_chain ?? ''} /></span>}
                      </span>
                    </button>
                    {!i.checked && (
                      <div className="flex items-center rounded-full bg-card-2">
                        <button onClick={() => patch.mutate({ id: i.id, body: { qty: i.qty - 1 } })} className="pressable grid size-8 place-items-center" aria-label="-"><Minus size={15} /></button>
                        <span className="tabular w-5 text-center text-[14px] font-semibold">{i.qty}</span>
                        <button onClick={() => patch.mutate({ id: i.id, body: { qty: i.qty + 1 } })} className="pressable grid size-8 place-items-center" aria-label="+"><Plus size={15} /></button>
                      </div>
                    )}
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
          {done.length > 0 && (
            <button onClick={() => clearChecked.mutate()} className="pressable mx-auto mt-3 block rounded-full px-4 py-2 text-[14px] font-semibold text-muted">{t('list.clearChecked')}</button>
          )}
        </>
      )}
    </div>
  );
}

function Optimizer({ o }: { o: Optimization }) {
  const { t } = useI18n();
  const top = o.stores.slice(0, 4);
  const best = o.best_single;
  const worstComplete = useMemo(() => {
    const full = o.stores.filter((s) => s.missing.length === (best?.missing.length ?? 0));
    return full.length > 1 ? full[full.length - 1].total : null;
  }, [o, best]);
  if (!best) return null;
  return (
    <section className="mb-4 overflow-hidden rounded-[18px] bg-card shadow-[var(--shadow-card)]">
      <div className="bg-accent-soft px-4 pb-4 pt-3.5">
        <div className="flex items-center gap-1.5 text-[12.5px] font-semibold uppercase tracking-[0.04em] text-accent"><Trophy size={14} />{t('list.cheapest')}</div>
        <div className="mt-2 flex items-center gap-3">
          <ChainTile chain={best.chain} size={40} />
          <div className="min-w-0 flex-1">
            <ChainName chain={best.chain} className="block truncate text-[18px] font-semibold" />
            <div className="text-[13px] text-muted">
              {t('list.oneStore')}
              {best.missing.length > 0 && <> · {t('list.missing', { n: best.missing.length })}</>}
              {worstComplete && worstComplete - best.total >= 0.1 && <> · {t('list.save', { v: eur(worstComplete - best.total) })}</>}
            </div>
          </div>
          <Price value={best.total} size="lg" className="text-accent" />
        </div>
      </div>
      <div className="divide-y divide-line">
        {top.slice(1).map((s) => (
          <div key={s.chain} className="flex items-center gap-3 px-4 py-2.5">
            <ChainTile chain={s.chain} size={26} />
            <ChainName chain={s.chain} className="flex-1 truncate text-[14.5px]" />
            {s.missing.length > 0 && <span className="text-[12px] text-subtle">{t('list.missing', { n: s.missing.length })}</span>}
            <Price value={s.total} size="sm" className="text-muted" />
          </div>
        ))}
        {o.best_pair && (
          <div className="flex items-center gap-3 px-4 py-2.5">
            <Store size={18} className="text-muted" />
            <span className="flex-1 truncate text-[14px]">{t('list.twoStores')}: <ChainName chain={o.best_pair.chains[0]} /> + <ChainName chain={o.best_pair.chains[1]} /></span>
            <Price value={o.best_pair.total} size="sm" />
          </div>
        )}
        <div className="flex items-center gap-3 px-4 py-2.5 text-muted">
          <span className="flex-1 text-[13px]">{t('list.anywhere')}</span>
          <Price value={o.cheapest_anywhere} size="sm" />
        </div>
        {o.unlinked.length > 0 && <div className="px-4 py-2 text-[12.5px] text-subtle">{t('list.unlinked', { n: o.unlinked.length })}</div>}
      </div>
    </section>
  );
}
