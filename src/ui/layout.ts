export type Layout = 'tall' | 'rail' | 'book' | 'stack';

/**
 * Which arrangement suits a space of w by h CSS pixels. Sizes to keep in mind: iPhone Duo is 466 x 678 closed
 * and 951 x 669 open, less whatever the browser takes; bar phones run from 360 x 640 to 440 x 956.
 */
export function layoutFor(w: number, h: number): Layout {
  if (w >= 800 && h >= 500 && w >= h) return 'book';
  if (w >= 600 && h > w) return 'stack';
  return w / h >= 0.62 ? 'rail' : 'tall';
}
/** Layouts with room to keep the panel open next to the fight. */
export const roomy = (l: Layout) => l === 'book' || l === 'stack';
