import type { Flyer } from '@/lib/types';

/** How to show a flyer: its own page images when there are some, else the shop's viewer, else its cover. */
export function flyerMode(f: Pick<Flyer, 'pages' | 'embed_url' | 'cover'>): 'pages' | 'web' | 'cover' | 'none' {
  if (f.pages.length > 1) return 'pages';
  if (f.embed_url?.startsWith('https://')) return 'web';
  return f.pages.length || f.cover ? 'cover' : 'none';
}
