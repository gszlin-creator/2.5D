import { Sheet, type Ramp, hash } from './dots';
/* The skills' pictures, cut from the same drawings as before but in dots, lit from the upper left. */
export interface Mask { n: number; on: Uint8Array }
const masks = new Map<string, Mask>(), large = new Map<string, Mask>();
/** The same picture at forty dots, flat, for looks with finer dots. */
export function bigIcon(s: Sheet, k: string, x: number, y: number, c: number, hole: number) { const m = large.get(k); if (m) for (let i = 0; i < m.on.length; i++) if (m.on[i]) s.set(x + i % m.n, y + Math.floor(i / m.n), m.on[i] === 2 ? hole : c); }
/** Draws every picture small, once. on: 1 is the thing, 2 is a hole or a line in it. */
export async function learnIcons(all: Record<string, string>, n: number) {
  await Promise.all(Object.entries(all).map(async ([k, d]) => {
    const im = new Image(); im.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}" viewBox="0 0 48 48" fill="#f00" color="#f00">${d.replaceAll(/var\(--cut,[^)]*\)/g, '#0f0').replaceAll('currentColor', '#f00')}</svg>`)}`; await im.decode();
    const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d')!; g.drawImage(im, 0, 0, n, n); const p = g.getImageData(0, 0, n, n).data, on = new Uint8Array(n * n);
    for (let i = 0; i < on.length; i++) on[i] = p[i * 4 + 3] < 120 ? 0 : p[i * 4 + 1] > p[i * 4] ? 2 : 1;
    (n > 30 ? large : masks).set(k, { n, on });
  }));
}
export const icon = (k: string) => masks.get(k);
/** r runs dark to light, four tones. */
export function drawIcon(s: Sheet, k: string, x: number, y: number, r: Ramp) {
  const m = masks.get(k); if (!m) return; const { n, on } = m, at = (i: number, j: number) => (i < 0 || j < 0 || i >= n || j >= n ? 0 : on[j * n + i]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = at(i, j); if (!v) continue; if (v === 2) { s.set(x + i, y + j, r[0]); continue; }
    const lit = at(i, j - 1) !== 1 || at(i - 1, j) !== 1, low = at(i, j + 1) !== 1 || at(i + 1, j) !== 1; s.set(x + i, y + j, lit ? r[3] : low ? r[1] : r[2]); }
}
export const speck = hash;
