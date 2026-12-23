/** The web app's colours (frontend/src/index.css). Purple is only for bonus points; green for prices, savings and the main action. */
const light = {
  bg: '#f4f5f2',
  card: '#ffffff',
  card2: '#f9faf8',
  fg: '#141614',
  muted: '#5e655e',
  subtle: '#8a918a',
  line: 'rgba(20,22,20,0.08)',
  lineStrong: 'rgba(20,22,20,0.14)',
  accent: '#15803d',
  accentFill: '#16a34a',
  accentFillPressed: '#15803d',
  accentFg: '#ffffff',
  accentSoft: '#e3f5e8',
  danger: '#c2410c',
  points: '#7c3aed',
  pointsSoft: '#efe7fd',
};

export type Palette = typeof light;

const dark: Palette = {
  bg: '#0c0d0c',
  card: '#171917',
  card2: '#1d201d',
  fg: '#f1f3f0',
  muted: '#a3aaa2',
  subtle: '#7b827a',
  line: 'rgba(255,255,255,0.08)',
  lineStrong: 'rgba(255,255,255,0.14)',
  accent: '#4ade80',
  accentFill: '#22c55e',
  accentFillPressed: '#16a34a',
  accentFg: '#052e14',
  accentSoft: 'rgba(34,197,94,0.14)',
  danger: '#fb923c',
  points: '#b794f6',
  pointsSoft: 'rgba(167,139,250,0.16)',
};

export const palettes = { light, dark };
export const radius = { card: 22, tile: 12 };
