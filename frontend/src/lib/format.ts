export const eur = (v: number | null | undefined, digits = 2) =>
  v == null ? '–' : new Intl.NumberFormat('el-GR', { style: 'currency', currency: 'EUR', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);

export const unitLabel = (u: string | null, lang: 'el' | 'en') => {
  if (!u) return '';
  const el: Record<string, string> = { kg: 'κιλό', lt: 'λίτρο', 'τεμ': 'τεμ.' };
  const en: Record<string, string> = { kg: 'kg', lt: 'l', 'τεμ': 'pc' };
  return (lang === 'el' ? el : en)[u] ?? u;
};

export const pctOff = (price: number, old: number | null) => (old && old > price ? Math.round(((old - price) / old) * 100) : null);

export function timeAgo(iso: string, lang: 'el' | 'en') {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(lang === 'el' ? 'el' : 'en', { numeric: 'auto' });
  if (s < 60) return rtf.format(0, 'minute');
  if (s < 3600) return rtf.format(-Math.round(s / 60), 'minute');
  if (s < 86400) return rtf.format(-Math.round(s / 3600), 'hour');
  return rtf.format(-Math.round(s / 86400), 'day');
}

export const shortDate = (iso: string, lang: 'el' | 'en') =>
  new Date(iso).toLocaleDateString(lang === 'el' ? 'el-GR' : 'en-GB', { day: 'numeric', month: 'short' });
