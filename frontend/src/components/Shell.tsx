import type { ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router';
import { BadgePercent, Bell, Home, ListChecks, WalletCards } from 'lucide-react';
import { useI18n, type TKey } from '../lib/i18n';
import { useLists, useNotifications } from '../lib/queries';
import { InfoTip } from './ui';

const TABS: { to: string; icon: typeof Home; key: TKey }[] = [
  { to: '/', icon: Home, key: 'tab.home' },
  { to: '/deals', icon: BadgePercent, key: 'tab.deals' },
  { to: '/wallet', icon: WalletCards, key: 'tab.wallet' },
  { to: '/list', icon: ListChecks, key: 'tab.list' },
  { to: '/watch', icon: Bell, key: 'tab.watch' },
];

/**
 * App frame. Phones: content + a translucent bottom tab bar padded for the home indicator.
 * Wide screens: a left rail instead. Tab switches don't animate the bar (used constantly) — only the
 * icon/label colour changes.
 */
export function Shell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const unread = useNotifications().data?.filter((n) => !n.read).length ?? 0;
  const listCount = useLists().data?.[0]?.items.filter((i) => !i.checked).length ?? 0;

  const badge = (to: string) => (to === '/watch' ? unread : to === '/list' ? listCount : 0);

  return (
    <div className="min-h-dvh md:flex">
      <nav className="sticky top-0 hidden h-dvh w-[232px] shrink-0 flex-col gap-1 border-r border-line px-3 py-6 md:flex">
        <div className="mb-6 flex items-center gap-2.5 px-3">
          <img src="/icon.svg" alt="" className="size-8 rounded-[9px]" />
          <span className="text-[18px] font-bold tracking-[-0.02em]">HyperMarket</span>
        </div>
        {TABS.map(({ to, icon: Icon, key }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `pressable flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[15px] font-medium transition-colors duration-150 ${
                isActive ? 'bg-accent-soft text-accent' : 'text-fg hover:bg-card'
              }`
            }
          >
            <Icon size={20} strokeWidth={2.1} />
            <span className="flex-1">{t(key)}</span>
            {badge(to) > 0 && <span className="tabular rounded-full bg-accent-fill px-1.5 text-[11.5px] font-bold text-accent-fg">{badge(to)}</span>}
          </NavLink>
        ))}
      </nav>

      <main className="mx-auto w-full max-w-[720px] px-4 pb-[calc(96px+env(safe-area-inset-bottom,0px))] pt-[env(safe-area-inset-top,0px)] md:pb-12 md:pt-6">
        {children}
      </main>

      <nav
        className="bar-blur fixed inset-x-0 bottom-0 z-40 border-t border-line pb-[env(safe-area-inset-bottom,0px)] md:hidden"
        aria-label="Main"
      >
        <div className="mx-auto flex max-w-[560px]">
          {TABS.map(({ to, icon: Icon, key }) => {
            const active = to === '/' ? pathname === '/' : pathname.startsWith(to);
            const n = badge(to);
            return (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={`relative flex flex-1 flex-col items-center gap-[3px] pb-1.5 pt-2 text-[10.5px] font-semibold transition-colors duration-150 active:opacity-60 ${
                  active ? 'text-accent' : 'text-subtle'
                }`}
              >
                <span className="relative">
                  <Icon size={25} strokeWidth={active ? 2.3 : 1.9} />
                  {n > 0 && (
                    <span className="tabular absolute -right-2.5 -top-1 min-w-[17px] rounded-full bg-[#ff3b30] px-1 text-center text-[10.5px] font-bold leading-[17px] text-white ring-2 ring-[var(--bg)]">
                      {n > 99 ? '99+' : n}
                    </span>
                  )}
                </span>
                {t(key)}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

/** iOS-style large title; `info` adds a small (i) with the explanation instead of a sub-line. */
export function PageHeader({ title, actions, info, subtitle }: { title: ReactNode; actions?: ReactNode; info?: ReactNode; subtitle?: ReactNode }) {
  return (
    <header className="flex items-end justify-between gap-3 pb-3 pt-5 md:pt-2">
      <div className="min-w-0">
        <h1 className="flex items-center gap-1.5 text-[32px] font-bold leading-[1.1] tracking-[-0.03em]">
          <span className="truncate">{title}</span>
          {info && <InfoTip size={17}>{info}</InfoTip>}
        </h1>
        {subtitle && <div className="mt-1 text-[14px] text-muted">{subtitle}</div>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2 pb-1">{actions}</div>}
    </header>
  );
}

export function IconButton({ children, onClick, label, to }: { children: ReactNode; onClick?: () => void; label: string; to?: string }) {
  const cls = 'pressable relative grid size-10 place-items-center rounded-full bg-card text-fg shadow-[var(--shadow-card)]';
  if (to) return <NavLink to={to} aria-label={label} className={cls}>{children}</NavLink>;
  return <button onClick={onClick} aria-label={label} className={cls}>{children}</button>;
}
