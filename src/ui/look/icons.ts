import type { Sheet } from './dots';

/* The skills' pictures, cut from the drawings in kit.ts into dots. */
interface Mask { n: number; on: Uint8Array }
const masks = new Map<string, Mask>();
/** A picture in two flat colours: the thing, and the holes in it. */
export function bigIcon(s: Sheet, k: string, x: number, y: number, c: number, hole: number) { const m = masks.get(k); if (m) for (let i = 0; i < m.on.length; i++) if (m.on[i]) s.set(x + i % m.n, y + Math.floor(i / m.n), m.on[i] === 2 ? hole : c); }
/** Draws every picture n dots wide, once. on: 1 is the thing, 2 is a hole or a line in it. */
export async function learnIcons(all: Record<string, string>, n: number) {
  await Promise.all(Object.entries(all).map(async ([k, d]) => {
    const im = new Image(); im.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}" viewBox="0 0 48 48" fill="#f00" color="#f00">${d.replaceAll(/var\(--cut,[^)]*\)/g, '#0f0').replaceAll('currentColor', '#f00')}</svg>`)}`; await im.decode();
    const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d')!; g.drawImage(im, 0, 0, n, n); const p = g.getImageData(0, 0, n, n).data, on = new Uint8Array(n * n);
    for (let i = 0; i < on.length; i++) on[i] = p[i * 4 + 3] < 120 ? 0 : p[i * 4 + 1] > p[i * 4] ? 2 : 1;
    masks.set(k, { n, on });
  }));
}
