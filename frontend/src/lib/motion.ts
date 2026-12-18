/** Shared motion values, so every screen moves with the same physics. */
import type { Transition } from 'motion/react';

export const EASE_OUT = [0.23, 1, 0.32, 1] as const;
export const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;
export const EASE_DRAWER = [0.32, 0.72, 0, 1] as const;

/** Sheets and drawers: the iOS sheet curve. */
export const sheetIn: Transition = { duration: 0.42, ease: EASE_DRAWER };
export const sheetOut: Transition = { duration: 0.24, ease: EASE_OUT };

/** Layout moves (wallet cards, reordering): a spring that settles without wobble. */
export const layoutSpring: Transition = { type: 'spring', duration: 0.5, bounce: 0.12 };

/** Small pops (badges, toggles). */
export const popSpring: Transition = { type: 'spring', duration: 0.35, bounce: 0.25 };

/** Page-level fade: tab switches happen a lot, so this stays short. */
export const pageFade: Transition = { duration: 0.16, ease: EASE_OUT };
