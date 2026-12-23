/** The lowest price in any shop, day by day. */
export type Point = { day: string; price: number; chain: string };

export function lowestByDay(history: Record<string, { day: string; price: number }[]>): Point[] {
  const chains = Object.entries(history);
  const days = [...new Set(chains.flatMap(([, ps]) => ps.map((p) => p.day)))].sort();
  return days.map((day) => {
    let best: Point | null = null;
    for (const [chain, ps] of chains) {
      let price: number | null = null; // a shop's price holds until it changes
      for (const p of ps) if (p.day <= day) price = p.price;
      if (price !== null && (!best || price < best.price)) best = { day, price, chain };
    }
    return best!;
  });
}

const time = (day: string) => new Date(`${day}T00:00:00Z`).getTime();

/** The stepped line in a box of w × h. Days are spaced by date, so a gap in the data stays a gap. */
export function chartPath(points: Point[], w: number, h: number, pad = 8) {
  const t0 = time(points[0].day);
  const span = time(points[points.length - 1].day) - t0 || 1;
  const prices = points.map((p) => p.price);
  const lo = Math.min(...prices);
  const range = Math.max(...prices) - lo;
  const xs = points.map((p) => pad + ((time(p.day) - t0) / span) * (w - 2 * pad));
  const ys = points.map((p) => (range ? h - pad - ((p.price - lo) / range) * (h - 2 * pad) * 0.85 : h / 2));
  const line = xs.reduce((d, x, i) => (i ? `${d}H${x}V${ys[i]}` : `M${x} ${ys[0]}`), '');
  return { xs, ys, line, area: `${line}V${h}H${xs[0]}Z` };
}

export const nearest = (xs: number[], x: number) => xs.reduce((best, v, i) => (Math.abs(v - x) < Math.abs(xs[best] - x) ? i : best), 0);
