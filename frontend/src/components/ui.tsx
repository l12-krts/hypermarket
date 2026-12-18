import NumberFlow from '@number-flow/react';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { Gift, Info, Percent, Sparkles, Tag } from 'lucide-react';
import { Button as AriaButton, Dialog as AriaDialog, DialogTrigger } from 'react-aria-components';
import { Popover } from 'krts.ui';
import type { DealType, Listing } from '../lib/api';
import { useChains } from '../lib/queries';
import { useI18n } from '../lib/i18n';
import { eur, pctOff } from '../lib/format';

/** Animated price. Digits roll when a value changes (filters, quantities, live search filling in). */
export function Price({ value, className = '', size = 'md' }: { value: number | null | undefined; className?: string; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const cls = { sm: 'text-[14px]', md: 'text-[17px]', lg: 'text-[22px]', xl: 'text-[34px]' }[size];
  if (value == null) return <span className={`${cls} ${className}`}>–</span>;
  return (
    <NumberFlow
      value={value}
      locales="el-GR"
      format={{ style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 }}
      className={`tabular font-semibold tracking-[-0.02em] ${cls} ${className}`}
      transformTiming={{ duration: 450, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }}
      spinTiming={{ duration: 450, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }}
    />
  );
}

export function ChainDot({ chain, size = 8 }: { chain: string; size?: number }) {
  const { map } = useChains();
  return <span className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: map[chain]?.color ?? '#999' }} />;
}

export function ChainName({ chain, className = '' }: { chain: string; className?: string }) {
  const { map } = useChains();
  const { lang } = useI18n();
  const c = map[chain];
  return <span className={className}>{c ? (lang === 'en' ? c.name_en : c.name) : chain}</span>;
}

/** The chain's real logo mark on a white tile (falls back to a monogram in the brand colour). */
export function ChainTile({ chain, size = 36 }: { chain: string; size?: number }) {
  const { map } = useChains();
  const c = map[chain];
  if (c?.logo) {
    return (
      <span
        className="grid shrink-0 place-items-center overflow-hidden bg-white shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]"
        style={{ width: size, height: size, borderRadius: size * 0.28 }}
        title={c.name}
      >
        <img src={c.logo} alt={c.name} className="size-[82%] object-contain" draggable={false} />
      </span>
    );
  }
  const label = (c?.name ?? chain).replace(/[^\p{L}]/gu, '').slice(0, 2);
  return (
    <span
      className="grid shrink-0 place-items-center font-bold text-white"
      style={{ width: size, height: size, borderRadius: size * 0.28, background: c?.color ?? '#777', fontSize: size * 0.36, letterSpacing: '-0.02em' }}
    >
      {label}
    </span>
  );
}

/** Wide logo when the chain has one (section headers), otherwise tile + name. */
export function ChainWordmark({ chain, height = 22 }: { chain: string; height?: number }) {
  const { map } = useChains();
  const c = map[chain];
  if (c?.wordmark) return <img src={c.wordmark} alt={c.name} style={{ height }} className="w-auto max-w-[180px] object-contain" draggable={false} />;
  return <span className="inline-flex items-center gap-2"><ChainTile chain={chain} size={height + 6} /><ChainName chain={chain} className="text-[17px] font-semibold" /></span>;
}

const dealIcon: Partial<Record<DealType, ReactNode>> = {
  points: <Sparkles size={12} strokeWidth={2.5} />,
  spend_get: <Sparkles size={12} strokeWidth={2.5} />,
  multibuy: <Gift size={12} strokeWidth={2.5} />,
  percent: <Percent size={12} strokeWidth={2.5} />,
  price_cut: <Tag size={12} strokeWidth={2.5} />,
};

/** Compact text for a deal: "6€ → 67 πόντοι" instead of the store's long sentence. */
export function dealShort(l: Pick<Listing, 'deal_type' | 'deal_text' | 'price' | 'old_price' | 'points'> & { spend_threshold?: number | null }, lang: 'el' | 'en' = 'el') {
  const off = pctOff(l.price, l.old_price);
  const pts = lang === 'el' ? 'πόντοι' : 'pts';
  const t = l.deal_text ?? '';
  if (l.deal_type === 'spend_get' || l.deal_type === 'points') {
    const spend = l.spend_threshold ?? Number(t.match(/(\d+(?:[.,]\d+)?)\s*€/)?.[1]?.replace(',', '.') ?? NaN);
    if (l.points && Number.isFinite(spend)) return `${spend}€ → ${l.points} ${pts}`;
    if (l.points) return `+${l.points} ${pts}`;
    return t; // e.g. "Extra Bonus πόντοι" is already short
  }
  if (off && (!t || l.deal_type === 'percent' || l.deal_type === 'other')) return `-${off}%`;
  return t;
}

/**
 * Deal pill. `solid` is for pills that sit on top of product photos: an opaque fill with white text so it
 * stays readable on any image (the tinted style is for pills on the card surface).
 */
export function DealPill({ l, compact, solid }: {
  l: Pick<Listing, 'deal_type' | 'deal_text' | 'price' | 'old_price' | 'points'> & { spend_threshold?: number | null }; compact?: boolean; solid?: boolean;
}) {
  const { lang } = useI18n();
  const pts = l.deal_type === 'points' || l.deal_type === 'spend_get';
  let text = compact || solid ? dealShort(l, lang) : (l.deal_text || dealShort(l, lang));
  if (!text) return null;
  if (compact && text.length > 24) text = text.slice(0, 23) + '…';
  const tone = solid
    ? pts ? 'bg-[#7c3aed] text-white shadow-[0_2px_8px_rgb(124_58_237/0.35)]' : 'bg-accent-fill text-white shadow-[0_2px_8px_rgb(22_163_74/0.3)]'
    : pts ? 'bg-points-soft text-points' : 'bg-accent-soft text-accent';
  return (
    <span className={`inline-flex max-w-full items-center gap-1 truncate rounded-full px-2 py-[3.5px] text-[11.5px] font-bold leading-none ${tone}`}>
      {dealIcon[l.deal_type ?? 'percent'] ?? null}
      <span className="truncate">{text}</span>
    </span>
  );
}

export function OldPrice({ value }: { value: number | null }) {
  if (!value) return null;
  return <span className="tabular text-[13px] text-subtle line-through decoration-1">{eur(value)}</span>;
}

export function Segmented<T extends string>({ value, onChange, options, id }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; id: string;
}) {
  return (
    <div role="tablist" className="relative flex rounded-[12px] bg-line p-[3px]">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className="relative flex-1 rounded-[9px] px-3 py-[7px] text-[13.5px] font-semibold"
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 rounded-[9px] bg-card shadow-[0_1px_3px_rgb(0_0_0/0.12)]"
                transition={{ type: 'spring', duration: 0.35, bounce: 0.15 }}
              />
            )}
            <span className={`relative transition-colors duration-150 ${active ? 'text-fg' : 'text-muted'}`}>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Chip({ active, onClick, children }: { active?: boolean; onClick?: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`pressable inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-[7px] text-[13.5px] font-semibold transition-colors duration-150 ${
        active ? 'bg-fg text-bg' : 'bg-card text-fg shadow-[inset_0_0_0_1px_var(--line-strong)]'
      }`}
    >
      {children}
    </button>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2.5 mt-7 flex items-end justify-between px-1">
      <h2 className="text-[20px] font-bold tracking-[-0.02em]">{children}</h2>
      {action}
    </div>
  );
}

export function Empty({ icon, title, hint, action }: { icon: ReactNode; title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="enter flex flex-col items-center px-8 py-14 text-center">
      <div className="mb-4 grid size-16 place-items-center rounded-[20px] bg-accent-soft text-accent">{icon}</div>
      <div className="flex items-center gap-1 text-[17px] font-semibold">{title}{hint && <InfoTip>{hint}</InfoTip>}</div>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ProductImage({ src, alt, size = 56 }: { src: string | null; alt: string; size?: number }) {
  return (
    <div className="grid shrink-0 place-items-center overflow-hidden rounded-[12px] bg-white" style={{ width: size, height: size }}>
      {src ? (
        <img src={src} alt={alt} loading="lazy" decoding="async" className="size-full object-contain p-1" referrerPolicy="no-referrer"
          onError={(e) => { (e.currentTarget as HTMLImageElement).style.visibility = 'hidden'; }} />
      ) : (
        <Tag size={size * 0.36} className="text-black/20" />
      )}
    </div>
  );
}

export function RowSkeleton({ n = 6 }: { n?: number }) {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="surface flex items-center gap-3 p-3">
          <div className="skeleton size-14 rounded-[12px]" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3.5 w-3/4" />
            <div className="skeleton h-3 w-1/3" />
          </div>
          <div className="skeleton h-5 w-14" />
        </div>
      ))}
    </div>
  );
}

export function PrimaryButton({ children, onClick, disabled, className = '', type = 'button' }: {
  children: ReactNode; onClick?: () => void; disabled?: boolean; className?: string; type?: 'button' | 'submit';
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`pressable inline-flex h-[50px] items-center justify-center gap-2 rounded-[14px] bg-accent-fill px-5 text-[16px] font-semibold text-accent-fg disabled:opacity-45 ${className}`}
    >
      {children}
    </button>
  );
}

export function GhostButton({ children, onClick, className = '' }: { children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      onClick={onClick}
      className={`pressable inline-flex h-[44px] items-center justify-center gap-2 rounded-[12px] bg-card-2 px-4 text-[15px] font-semibold text-fg shadow-[inset_0_0_0_1px_var(--line)] ${className}`}
    >
      {children}
    </button>
  );
}

/**
 * Small (i) that reveals a short explanation in a popover. Tap on phones, click or keyboard on desktop.
 * Used instead of explanatory sub-lines under titles.
 */
export function InfoTip({ children, label = 'Info', size = 16 }: { children: ReactNode; label?: string; size?: number }) {
  return (
    <DialogTrigger>
      <AriaButton
        aria-label={label}
        className="pressable inline-grid shrink-0 place-items-center rounded-full align-middle text-subtle outline-none transition-colors duration-150 hover:text-fg focus-visible:ring-2 focus-visible:ring-accent-fill/50"
        style={{ width: size + 10, height: size + 10 }}
      >
        <Info size={size} strokeWidth={2.2} />
      </AriaButton>
      <Popover placement="bottom" offset={6} className="max-w-[280px]">
        <AriaDialog className="px-3.5 py-2.5 text-[13.5px] font-normal leading-snug tracking-normal text-fg outline-none">{children}</AriaDialog>
      </Popover>
    </DialogTrigger>
  );
}
