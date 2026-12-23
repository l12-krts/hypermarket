/** The maths of the Cover Flow row. `pos` is the card at the centre and can lie between two cards. */

export const CARD_RATIO = 1.586; // ID-1, the size of a bank card
export const PERSPECTIVE = 1000;
const TURN = 62;

export const cardWidth = (screen: number) => Math.min(310, screen - 78);

function clamp(v: number, min: number, max: number) {
  'worklet';
  return Math.min(max, Math.max(min, v));
}

/** Where one card sits. `selected` runs from 0 to 1 while the centre card rises for its barcode. */
export function cardPose(index: number, pos: number, selected: number, cw: number, reduced: boolean) {
  'worklet';
  const d = index - pos;
  const a = Math.abs(d);
  const near = clamp(d, -1, 1);
  const centre = a < 0.5;
  // React Native has no translateZ, so depth becomes the size it would have in perspective.
  const z = -160 * Math.min(a, 1) - 14 * Math.max(0, a - 1);
  const scale = reduced ? 1 : PERSPECTIVE / (PERSPECTIVE - z);
  const x = reduced ? d * (cw + 14) : (near * 0.5 + (d - near) * 0.2) * cw * scale;
  const leave = centre ? 0 : selected;
  return {
    x: x + Math.sign(d) * 0.5 * cw * leave,
    y: centre ? -0.42 * (cw / CARD_RATIO) * selected : 0,
    scale: centre ? scale * (1 + 0.03 * selected) : scale,
    rotateY: reduced ? 0 : TURN * clamp(pos - index, -1, 1),
    opacity: clamp(4 - a, 0, 1) * clamp(1 - leave / 0.77, 0, 1),
    shade: reduced ? 0 : 0.3 * Math.min(a, 1),
    zIndex: 100 - Math.round(10 * a),
  };
}

/** The card a release lands on. `velocity` is in cards per second; a flick adds one card at most. */
export function snapTarget(pos: number, velocity: number, count: number) {
  'worklet';
  return clamp(Math.round(pos + clamp(0.0594 * velocity, -1, 1)), 0, Math.max(0, count - 1));
}

/** Pulling past either end gets heavier instead of stopping. */
export function rubber(pos: number, count: number) {
  'worklet';
  const last = Math.max(0, count - 1);
  if (pos < 0) return pos * 0.35;
  if (pos > last) return last + (pos - last) * 0.35;
  return pos;
}
