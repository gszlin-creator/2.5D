export type Layout = 'tall' | 'rail' | 'strip' | 'book' | 'stack';

/**
 * Which arrangement suits a space of w by h CSS pixels, `side` of it down the right edge kept back by the phone.
 * Sizes to keep in mind, the Duo's measured on George's own phone: iPhone Duo closed is 466 x 678 from the home
 * screen, with a strip of about 84 for the camera, clock and battery, and 386 x 532 in Chrome (382 x 580 to 618 in
 * Safari), where the strip is not ours at all. Open it is 951 x 669. Bar phones run from 360 x 640 to 440 x 956.
 */
export function layoutFor(w: number, h: number, side = 0): Layout {
  if (w >= 800 && h >= 500 && w >= h) return 'book';
  if (w >= 600 && h > w) return 'stack';
  if (h > w && h >= 600 && side >= 64) return 'strip';
  // a column of controls beside the fight has to leave the fight room to be read
  return w > h || (w - side >= 440 && w / h >= 0.62) ? 'rail' : 'tall';
}
/** Layouts with room to keep the panel open next to the fight. */
export const roomy = (l: Layout) => l === 'book' || l === 'stack';
