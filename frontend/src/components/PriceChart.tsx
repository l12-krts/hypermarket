import { useMemo, useRef, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { eur, shortDate } from '../lib/format';
import { ChainName } from './ui';

/*
 * Price history: change over time → a line chart, one stepped line per chain (prices change at most daily).
 * Colours come from the validated categorical palette (dataviz reference), assigned by chain identity so a
 * chain keeps its colour whatever else is shown; brand colours are not used because several chains are red.
 * At most 4 series (the cheapest chains); identity is also carried by a legend and end-of-line labels.
 */
const SLOT_LIGHT = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
const SLOT_DARK = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'];
const CHAIN_SLOT: Record<string, number> = {
  ab: 0, sklavenitis: 1, masoutis: 2, mymarket: 3, galaxias: 4, xalkiadakis: 5, thanopoulos: 6, synka: 7,
  kritikos: 2, lidl: 0, bazaar: 4, marketin: 6, efresh: 5,
};

type Series = { chain: string; points: { day: string; price: number }[] };

export function PriceChart({ history }: { history: Record<string, { day: string; price: number }[]> }) {
  const { t, lang } = useI18n();
  const dark = document.documentElement.classList.contains('dark');
  const colors = dark ? SLOT_DARK : SLOT_LIGHT;
  const [hover, setHover] = useState<number | null>(null);
  const box = useRef<SVGSVGElement>(null);

  const { series, days, min, max } = useMemo(() => {
    const all: Series[] = Object.entries(history).map(([chain, points]) => ({ chain, points }));
    all.sort((a, b) => a.points[a.points.length - 1].price - b.points[b.points.length - 1].price);
    const series = all.slice(0, 4);
    const days = [...new Set(series.flatMap((s) => s.points.map((p) => p.day)))].sort();
    const prices = series.flatMap((s) => s.points.map((p) => p.price));
    const lo = Math.min(...prices), hi = Math.max(...prices);
    const pad = Math.max((hi - lo) * 0.15, 0.05);
    return { series, days, min: Math.max(0, lo - pad), max: hi + pad };
  }, [history]);

  if (days.length < 2) {
    return <p className="rounded-[14px] bg-card-2 px-4 py-5 text-center text-[14px] text-muted">{t('product.historyEmpty')}</p>;
  }

  const W = 340, H = 170, L = 8, R = 52, T = 10, B = 22;
  const x = (i: number) => L + (i / (days.length - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const ticks = [min + (max - min) * 0.15, (min + max) / 2, max - (max - min) * 0.15];
  const color = (c: string) => colors[CHAIN_SLOT[c] ?? 0];

  // value of a series on a given day = its last known price up to that day (step after)
  const valueAt = (s: Series, di: number) => {
    let v: number | null = null;
    for (const p of s.points) if (p.day <= days[di]) v = p.price;
    return v;
  };
  const path = (s: Series) => {
    let d = '';
    let prev: number | null = null;
    days.forEach((_, i) => {
      const v = valueAt(s, i);
      if (v == null) return;
      if (prev == null) d += `M${x(i)},${y(v)}`;
      else d += `H${x(i)}V${y(v)}`;
      prev = v;
    });
    return d;
  };

  const onMove = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - L) / (W - L - R)) * (days.length - 1));
    setHover(Math.max(0, Math.min(days.length - 1, i)));
  };

  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-x-3 gap-y-1">
        {series.map((s) => (
          <span key={s.chain} className="inline-flex items-center gap-1.5 text-[12.5px] text-muted">
            <span className="inline-block h-[3px] w-3.5 rounded-full" style={{ background: color(s.chain) }} />
            <ChainName chain={s.chain} />
          </span>
        ))}
      </div>
      <div className="relative">
        <svg
          ref={box}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full touch-pan-y select-none overflow-visible"
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={() => setHover(null)}
          role="img"
          aria-label={t('product.history')}
        >
          {ticks.map((v) => (
            <g key={v}>
              <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeWidth={1} />
              <text x={W - R + 6} y={y(v) + 3.5} fontSize={10} fill="var(--subtle)" className="tabular">{eur(v)}</text>
            </g>
          ))}
          <text x={L} y={H - 5} fontSize={10} fill="var(--subtle)">{shortDate(days[0], lang)}</text>
          <text x={W - R} y={H - 5} fontSize={10} fill="var(--subtle)" textAnchor="end">{shortDate(days[days.length - 1], lang)}</text>
          {series.map((s) => (
            <path key={s.chain} d={path(s)} fill="none" stroke={color(s.chain)} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {hover != null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="var(--line-strong)" strokeWidth={1} />
              {series.map((s) => {
                const v = valueAt(s, hover);
                return v == null ? null : (
                  <circle key={s.chain} cx={x(hover)} cy={y(v)} r={4.5} fill={color(s.chain)} stroke="var(--card)" strokeWidth={2} />
                );
              })}
            </g>
          )}
        </svg>
        {hover != null && (
          <div
            className="pointer-events-none absolute top-0 z-10 min-w-36 rounded-[12px] bg-card px-3 py-2 text-[12.5px] shadow-[0_6px_24px_rgb(0_0_0/0.16)]"
            style={{ left: `${(x(hover) / W) * 100}%`, transform: `translateX(${x(hover) > W / 2 ? '-105%' : '5%'})` }}
          >
            <div className="mb-1 font-semibold">{shortDate(days[hover], lang)}</div>
            {series.map((s) => {
              const v = valueAt(s, hover);
              return v == null ? null : (
                <div key={s.chain} className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-muted">
                    <span className="inline-block size-2 rounded-full" style={{ background: color(s.chain) }} />
                    <ChainName chain={s.chain} />
                  </span>
                  <span className="tabular font-semibold text-fg">{eur(v)}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
