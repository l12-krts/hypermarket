/** The approved prototype's colours. Purple is only for bonus points; green for prices, savings and the main action. */
const light = {
  bg: '#f2f3f0',
  card: '#ffffff',
  card2: '#eceeea',
  fg: '#141614',
  muted: '#5e655e',
  subtle: '#8a918a',
  line: 'rgba(20,22,20,0.09)',
  lineStrong: 'rgba(20,22,20,0.14)',
  accent: '#15803d',
  accentFill: '#16a34a',
  accentFillPressed: '#15803d',
  accentFg: '#ffffff',
  accentSoft: '#dff3e5',
  danger: '#c2410c',
  badge: '#e5261c',
  thumb: '#ffffff',
  glass: 'rgba(255,255,255,0.93)',
  glassEdge: '#ffffff',
  points: '#6d28d9',
  pointsSoft: '#ede5fc',
};

export type Palette = typeof light;

const dark: Palette = {
  bg: '#0b0c0b',
  card: '#1a1c1a',
  card2: '#272a27',
  fg: '#f1f3f0',
  muted: '#a3aaa2',
  subtle: '#7b827a',
  line: 'rgba(255,255,255,0.09)',
  lineStrong: 'rgba(255,255,255,0.14)',
  accent: '#4ade80',
  accentFill: '#22c55e',
  accentFillPressed: '#16a34a',
  accentFg: '#052e14',
  accentSoft: '#14321f',
  danger: '#fb923c',
  badge: '#e5261c',
  thumb: '#4a4f4a',
  glass: 'rgba(43,47,43,0.95)',
  glassEdge: 'rgba(255,255,255,0.16)',
  points: '#b794f6',
  pointsSoft: '#2a2142',
};

export const palettes = { light, dark };
export const radius = { card: 22, tile: 12 };
