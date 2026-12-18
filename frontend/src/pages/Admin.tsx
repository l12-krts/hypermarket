import { useState } from 'react';
import { Navigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { HoldButton, toast } from 'krts.ui';
import { AlertTriangle, CheckCircle2, CircleSlash, Globe2, Play, RefreshCw, Trash2, UserPlus } from 'lucide-react';
import { api, type SourceHealth } from '../lib/api';
import { useChains, useMe } from '../lib/queries';
import { useI18n } from '../lib/i18n';
import { timeAgo } from '../lib/format';
import { PageHeader } from '../components/Shell';
import { ChainDot, InfoTip, PrimaryButton, SectionTitle } from '../components/ui';

type Users = { email: string; note: string | null; admin: boolean; signed_up: boolean; last_seen?: string | null }[];
type Sources = { sources: SourceHealth[]; totals: { products: number; listings: number; flyers: number }; state: { daily_running: boolean; daily_progress: string }; scrape_time: string };

export default function Admin() {
  const { t, lang } = useI18n();
  const me = useMe();
  const qc = useQueryClient();
  const { list: chains } = useChains();
  const users = useQuery({ queryKey: ['admin-users'], queryFn: () => api.get<Users>('/admin/users') });
  const sources = useQuery({
    queryKey: ['admin-sources'], queryFn: () => api.get<Sources>('/admin/sources'),
    refetchInterval: (q) => (q.state.data?.state.daily_running ? 3000 : 30_000),
  });
  const prefixes = useQuery({ queryKey: ['admin-prefixes'], queryFn: () => api.get<{ prefix: string; chain: string; learned: boolean }[]>('/admin/card-prefixes') });
  const [email, setEmail] = useState('');
  const [prefix, setPrefix] = useState({ prefix: '', chain: 'ab' });

  const allow = useMutation({
    mutationFn: () => api.post('/admin/users', { email }),
    onSuccess: () => { setEmail(''); qc.invalidateQueries({ queryKey: ['admin-users'] }); },
    onError: (e) => toast.error((e as Error).message),
  });
  const disallow = useMutation({ mutationFn: (e: string) => api.del(`/admin/users/${encodeURIComponent(e)}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }) });
  const scrapeAll = useMutation({ mutationFn: () => api.post('/admin/scrape'), onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-sources'] }); qc.invalidateQueries({ queryKey: ['status'] }); } });
  const scrapeOne = useMutation({ mutationFn: (k: string) => api.post(`/admin/scrape/${k}`), onSuccess: () => toast('⏳') });
  const addPrefix = useMutation({ mutationFn: () => api.post('/admin/card-prefixes', prefix), onSuccess: () => { setPrefix({ ...prefix, prefix: '' }); qc.invalidateQueries({ queryKey: ['admin-prefixes'] }); } });
  const delPrefix = useMutation({ mutationFn: (p: string) => api.del(`/admin/card-prefixes/${p}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-prefixes'] }) });

  if (me.data && !me.data.is_admin) return <Navigate to="/" replace />;
  const running = sources.data?.state.daily_running;

  return (
    <div>
      <PageHeader title={t('admin.title')} subtitle={sources.data && `${sources.data.totals.products.toLocaleString()} products · ${sources.data.totals.listings.toLocaleString()} prices · ${sources.data.totals.flyers} flyers`} />

      <SectionTitle>{t('admin.people')}</SectionTitle>
      <form onSubmit={(e) => { e.preventDefault(); allow.mutate(); }} className="mb-2 flex gap-2">
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('admin.addEmail')} autoCapitalize="none"
          className="h-12 min-w-0 flex-1 rounded-[14px] bg-card px-4 shadow-[var(--shadow-card)] outline-none focus:ring-2 focus:ring-accent-fill/40" />
        <PrimaryButton type="submit" disabled={!email}><UserPlus size={18} />{t('admin.allow')}</PrimaryButton>
      </form>
      <div className="divide-y divide-line overflow-hidden rounded-[18px] bg-card shadow-[var(--shadow-card)]">
        {users.data?.map((u) => (
          <div key={u.email} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px] font-medium">{u.email}</div>
              <div className="text-[12.5px] text-muted">{u.admin ? 'admin' : u.signed_up ? `${t('admin.signedUp')}${u.last_seen ? ' · ' + timeAgo(u.last_seen, lang) : ''}` : t('admin.invited')}</div>
            </div>
            {!u.admin && (
              <HoldButton variant="danger" size="sm" holdDuration={900} onConfirm={() => disallow.mutate(u.email)} aria-label="remove"><Trash2 size={15} /></HoldButton>
            )}
          </div>
        ))}
      </div>

      <SectionTitle action={
        <button onClick={() => scrapeAll.mutate()} disabled={running} className="pressable inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-accent disabled:opacity-60">
          <RefreshCw size={15} className={running ? 'animate-spin' : ''} />{running ? `${t('admin.running')}: ${sources.data?.state.daily_progress}` : t('admin.scrapeAll')}
        </button>
      }>{t('admin.sources')}</SectionTitle>
      <div className="divide-y divide-line overflow-hidden rounded-[18px] bg-card shadow-[var(--shadow-card)]">
        {sources.data?.sources.map((s) => {
          const ok = s.last_run?.ok;
          return (
            <div key={s.key} className="flex items-start gap-3 px-4 py-3">
              <span className="mt-0.5">
                {!s.enabled ? <CircleSlash size={18} className="text-subtle" /> : ok ? <CheckCircle2 size={18} className="text-accent" /> : s.last_run ? <AlertTriangle size={18} className="text-danger" /> : <Globe2 size={18} className="text-subtle" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <a href={s.homepage} target="_blank" rel="noreferrer" className="text-[15px] font-medium">{s.name}</a>
                  <span className="rounded-full bg-card-2 px-1.5 py-[1px] text-[11px] text-muted">{s.kind}{s.needs_browser ? ' · chrome' : ''}</span>
                </div>
                <div className="text-[12.5px] leading-snug text-muted">
                  {!s.enabled ? `${t('admin.disabled')}: ${s.disabled_reason}` : s.last_run
                    ? `${s.last_run.task} · ${s.last_run.items} · ${timeAgo(s.last_run.at, lang)}${s.last_run.error ? ` · ${s.last_run.error}` : ''}`
                    : t('admin.never')}
                </div>
                <div className="text-[12px] text-subtle">{s.listings.toLocaleString()} prices{s.last_ok ? ` · ok ${timeAgo(s.last_ok, lang)}` : ''}</div>
              </div>
              {s.enabled && (
                <button onClick={() => scrapeOne.mutate(s.key)} className="pressable grid size-8 place-items-center rounded-full bg-card-2" aria-label={t('admin.run')}><Play size={14} /></button>
              )}
            </div>
          );
        })}
      </div>

      <SectionTitle><span className="inline-flex items-center gap-1">{t('admin.prefixes')}<InfoTip>{t('admin.prefixHint')}</InfoTip></span></SectionTitle>
      <form onSubmit={(e) => { e.preventDefault(); addPrefix.mutate(); }} className="mb-2 flex gap-2">
        <input value={prefix.prefix} onChange={(e) => setPrefix({ ...prefix, prefix: e.target.value.replace(/\D/g, '') })} inputMode="numeric" placeholder="2020…"
          className="tabular h-12 w-32 rounded-[14px] bg-card px-4 shadow-[var(--shadow-card)] outline-none" />
        <select value={prefix.chain} onChange={(e) => setPrefix({ ...prefix, chain: e.target.value })} className="h-12 min-w-0 flex-1 rounded-[14px] bg-card px-3 shadow-[var(--shadow-card)]">
          {chains.filter((c) => c.key !== 'other').map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}
        </select>
        <PrimaryButton type="submit" disabled={!prefix.prefix}>+</PrimaryButton>
      </form>
      <div className="flex flex-wrap gap-2">
        {prefixes.data?.map((p) => (
          <span key={p.prefix} className="inline-flex items-center gap-2 rounded-full bg-card py-1 pl-3 pr-1 text-[13.5px] shadow-[var(--shadow-card)]">
            <ChainDot chain={p.chain} /><span className="tabular font-mono">{p.prefix}</span>{p.learned && <span className="text-[11px] text-subtle">auto</span>}
            <button onClick={() => delPrefix.mutate(p.prefix)} className="grid size-6 place-items-center rounded-full text-subtle" aria-label="remove"><Trash2 size={12} /></button>
          </span>
        ))}
      </div>
    </div>
  );
}
