export type Layout = 'tall' | 'rail' | 'strip' | 'book' | 'stack';

/**
 * Which arrangement suits a page of w by h CSS pixels, `side` of it at the left and right kept back by the phone.
 * The iPhone Duo, closed and opened from the home screen, magnifies the page: 466 x 678 points of glass are about
 * 382 x 556 here, while the 84 it keeps back on the right is not scaled to match. So nothing may count on a Duo size:
 * an upright page with a wide strip kept back at its side is what makes it `strip`. In Chrome it is 386 x 532 and in
 * Safari 382 x 580 to 618, with the strip outside the page. Open it is up to 951 x 669. Bar phones: 360 x 640 to 440 x 956.
 */
export function layoutFor(w: number, h: number, side = 0): Layout {
  if (w >= 800 && h >= 500 && w >= h) return 'book';
  if (w >= 600 && h > w) return 'stack';
  if (h > w && side >= 40) return 'strip';
  // a column of controls beside the fight has to leave the fight room to be read
  return w > h || (w - side >= 440 && w / h >= 0.62) ? 'rail' : 'tall';
}
/** Layouts with room to keep the panel open next to the fight. */
export const roomy = (l: Layout) => l === 'book' || l === 'stack';
