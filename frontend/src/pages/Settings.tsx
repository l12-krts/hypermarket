import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronRight, Clock, Globe, LogOut, Moon, Shield, Smartphone } from 'lucide-react';
import { api } from '../lib/api';
import { useMe, useStatus } from '../lib/queries';
import { useI18n } from '../lib/i18n';
import { PageHeader } from '../components/Shell';
import { InfoTip, Segmented } from '../components/ui';

function Row({ icon, title, children, hint }: { icon: ReactNode; title: ReactNode; children?: ReactNode; hint?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-card-2 text-muted">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-0.5 text-[15.5px]">{title}{hint && <InfoTip>{hint}</InfoTip>}</div>
      </div>
      {children}
    </div>
  );
}

export function Settings() {
  const { t, lang, setLang } = useI18n();
  const me = useMe();
  const status = useStatus();
  const qc = useQueryClient();

  const changeLang = (l: 'el' | 'en') => {
    setLang(l);
    api.post('/auth/me/lang', { lang: l }).catch(() => {});
  };
  const logout = async () => {
    await api.post('/auth/logout');
    qc.clear();
    location.href = '/';
  };

  return (
    <div>
      <PageHeader title={t('settings.title')} />
      {me.data && (
        <div className="surface mb-5 flex items-center gap-3 p-4">
          {me.data.picture
            ? <img src={me.data.picture} alt="" className="size-12 rounded-full" referrerPolicy="no-referrer" />
            : <span className="grid size-12 place-items-center rounded-full bg-accent-soft text-[18px] font-bold text-accent">{(me.data.name ?? me.data.email)[0].toUpperCase()}</span>}
          <div className="min-w-0">
            <div className="truncate text-[17px] font-semibold">{me.data.name}</div>
            <div className="truncate text-[13.5px] text-muted">{me.data.email}</div>
          </div>
        </div>
      )}

      <div className="divide-y divide-line overflow-hidden rounded-[18px] bg-card shadow-[var(--shadow-card)]">
        <Row icon={<Globe size={17} />} title={t('settings.language')}>
          <div className="w-[140px]">
            <Segmented id="lang" value={lang} onChange={changeLang} options={[{ value: 'el', label: 'Ελληνικά' }, { value: 'en', label: 'English' }]} />
          </div>
        </Row>
        <Row icon={<Moon size={17} />} title={t('settings.appearance')} hint={t('settings.appearanceHint')} />
        <Row icon={<Clock size={17} />} title={t('settings.data')} hint={t('settings.schedule', { t: status.data?.scrape_time ?? '06:00' })} />
        <Row icon={<Smartphone size={17} />} title={t('settings.install')} hint={t('settings.installHint')} />
      </div>

      <div className="mt-5 divide-y divide-line overflow-hidden rounded-[18px] bg-card shadow-[var(--shadow-card)]">
        {me.data?.is_admin && (
          <Link to="/admin" className="flex items-center active:bg-card-2">
            <Row icon={<Shield size={17} />} title={t('settings.admin')}><ChevronRight size={18} className="text-subtle" /></Row>
          </Link>
        )}
        <button onClick={logout} className="block w-full text-left text-danger active:bg-card-2">
          <Row icon={<LogOut size={17} />} title={t('settings.logout')} />
        </button>
      </div>
      <p className="mt-8 text-center text-[12px] text-subtle">HyperMarket 1.0</p>
    </div>
  );
}
