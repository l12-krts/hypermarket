/** Every spring in the app. Described like on iOS: response (seconds) and damping (1 = settles without a bounce). */
export function spring(response: number, damping = 1) {
  'worklet';
  const w = (2 * Math.PI) / response;
  return { mass: 1, stiffness: w * w, damping: 2 * damping * w };
}

export const MOVE = spring(0.42);
export const SNAP = spring(0.42, 0.9); // after a flick
export const PRESS = spring(0.25);
