/** Prices, dates and small labels. Written out by hand because Hermes lacks parts of Intl. */
export type Lang = 'el' | 'en';

export function eur(v: number | null | undefined, digits = 2): string {
  if (v == null) return '–';
  const [whole, cents] = Math.abs(v).toFixed(digits).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, '.');
  return `${v < 0 ? '-' : ''}${grouped}${cents ? `,${cents}` : ''}\u00a0€`;
}

const UNITS: Record<Lang, Record<string, string>> = {
  el: { kg: 'κιλό', lt: 'λίτρο', τεμ: 'τεμ.' },
  en: { kg: 'kg', lt: 'l', τεμ: 'pc' },
};
export const unitLabel = (u: string | null, lang: Lang) => (u ? (UNITS[lang][u] ?? u) : '');

export const pctOff = (price: number, old: number | null) =>
  old && old > price ? Math.round(((old - price) / old) * 100) : null;

export function timeAgo(iso: string, lang: Lang): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  const min = Math.floor(s / 60);
  const hours = Math.floor(s / 3600);
  const days = Math.floor(s / 86400);
  if (min < 1) return lang === 'el' ? 'μόλις τώρα' : 'just now';
  if (days === 1) return lang === 'el' ? 'χθες' : 'yesterday';
  const [n, el, en] = days ? [days, ['ημέρα', 'ημέρες'], 'day'] as const
    : hours ? [hours, ['ώρα', 'ώρες'], 'hour'] as const
    : [min, ['λεπτό', 'λεπτά'], 'minute'] as const;
  return lang === 'el' ? `πριν από ${n} ${el[n === 1 ? 0 : 1]}` : `${n} ${en}${n === 1 ? '' : 's'} ago`;
}

const MONTHS: Record<Lang, string[]> = {
  el: ['Ιαν', 'Φεβ', 'Μαρ', 'Απρ', 'Μαΐ', 'Ιουν', 'Ιουλ', 'Αυγ', 'Σεπ', 'Οκτ', 'Νοε', 'Δεκ'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};
export function shortDate(iso: string, lang: Lang): string {
  // A plain date means that day here, not midnight in London.
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00`) : new Date(iso);
  return `${d.getDate()} ${MONTHS[lang][d.getMonth()]}`;
}
