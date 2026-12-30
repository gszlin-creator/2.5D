import type { SkillId, LoadId, GearId, JobId } from '../sim/data';

/* The kit. Cobbled together, but by someone with a sharp cleaver and a good eye: straight cuts from a few set
   angles, crisp outlines, and a few big fixings that each mean something. Everything is drawn here, so it stays
   sharp on any screen and needs no image files. */

type Pt = [number, number];
const path = (a: Pt[]) => `M${a.map((p) => p.map((n) => +n.toFixed(1)).join(' ')).join('L')}Z`;
const SOOT = '#16130f', SVG = 'http://www.w3.org/2000/svg';

/** Corner offsets, clockwise from the top left. Three boards and one slanted tab, and no others. */
const CUTS: Record<string, Pt[]> = { a: [[0, 5], [-3, 0], [0, -4], [9, 0]], b: [[8, 0], [0, 4], [-9, 0], [0, -3]], c: [[3, 0], [-9, 3], [0, 0], [0, -5]], n: [[11, 0], [0, 0], [-11, 0], [0, 0]] };
function board(w: number, h: number, c = 'a', point = 0): Pt[] {
  const q = ([[0, 0], [w, 0], [w, h], [0, h]] as Pt[]).map(([x, y], i): Pt => [x + CUTS[c][i][0], y + CUTS[c][i][1]]);
  if (point) q.splice(1, 2, [w - 6, 0], [w + point, h * 0.46], [w - 14, h]);
  return q;
}
/** One big cross-stitch. */
const cross = (x: number, y: number, c: string, r = 7) => `<path d="M${x - r} ${y - r * 0.8}L${x + r} ${y + r * 0.8}M${x + r} ${y - r * 0.8}L${x - r} ${y + r * 0.8}" stroke="${c}" stroke-width="4"/>`;

/** Health: six odd slats on a pole. The one being hit splinters, then goes dark. */
function slats(w: number, h: number, share: number) {
  const n = 6, k = share * n, sw = w / n, sk = 10, tone = ['#b4cc3c', '#93ab2c', '#c9e055'], up = [0, 5, -4, 3, -3, 2];
  const slat = (i: number, q: number): Pt[] => {
    const x = i * sw, W = sw * q, t = up[i], b = h + up[(i + 2) % 6];
    return q < 1 ? [[x + sk, t], [x + W + sk - 1, t], [x + W + 3, h * 0.36], [x + W + sk + 2, h * 0.46], [x + W - 5, b], [x, b]] : [[x + sk, t], [x + W + sk, t], [x + W, b], [x, b]];
  };
  let o = `<path d="${path([[-6, h * 0.4], [w + 20, h * 0.36], [w + 16, h * 0.64], [-6, h * 0.62]])}" fill="${SOOT}"/>`;
  for (let i = 0; i < n; i++) o += `<path d="${path(slat(i, 1))}" fill="#2a251d" stroke="${SOOT}" stroke-width="5"/>`;
  for (let i = 0; i < Math.ceil(k); i++) { const q = Math.min(1, k - i); if (q * sw > 7) o += `<path d="${path(slat(i, q))}" fill="${tone[i % 3]}" stroke="${SOOT}" stroke-width="3"/>`; }
  return o;
}

/** Draw the board behind a `.slab`, from its data attributes:
    cut (a, b, c, n), fill, key (an outline: the one loud thing), point (a shard to the right), mend (a green patch on
    the right end), wedge + alt + x (a second board stitched on, its colour, its thread), frac (a health bar instead). */
export function cut(e: HTMLElement) {
  const w = e.offsetWidth, h = e.offsetHeight, d = e.dataset;
  if (!w) return;
  let v = e.querySelector<SVGSVGElement>(':scope > svg.cut');
  if (!v) { v = document.createElementNS(SVG, 'svg'); v.setAttribute('class', 'cut'); v.setAttribute('aria-hidden', 'true'); e.prepend(v); }
  if (d.frac) { v.innerHTML = slats(w, h, +d.frac); return; }
  const p = path(board(w, h, d.cut, +(d.point ?? 0)));
  let o = '';
  if (d.key) o += `<path d="${p}" fill="${SOOT}" stroke="${SOOT}" stroke-width="15" transform="translate(3 4)"/><path d="${p}" fill="${d.key}" stroke="${d.key}" stroke-width="7"/>`;
  const m = +(d.mend ?? 0), g = +(d.wedge ?? 0);
  if (m) o += `<path d="${path([[w - m, -9], [w + 9, -5], [w + 3, h + 8], [w - m - 9, h + 5]])}" fill="#93ab2c" stroke="${SOOT}" stroke-width="3"/>`;
  o += `<path d="${m ? path([[0, 5], [w - m + 10, 0], [w - m - 2, h], [9, h]]) : p}" fill="${d.fill ?? 'var(--bone)'}"/>`;
  if (g) o += `<path d="${path([[w - g + 18, -4], [w + 5, -1], [w - 1, h + 4], [w - g, h + 1]])}" fill="${d.alt ?? SOOT}" stroke="${SOOT}" stroke-width="3"/>${[0.27, 0.73].map((t) => cross(w - g + 18 - 18 * t, h * t, d.x ?? '#93ab2c')).join('')}`;
  if (m) o += [0.27, 0.73].map((t) => cross(w - m + 4 - 8 * t, h * t, SOOT)).join('');
  v.innerHTML = o;
}
const fit = new ResizeObserver((es) => es.forEach((e) => cut(e.target as HTMLElement)));
export function cutAll(root: HTMLElement) { root.querySelectorAll<HTMLElement>('.slab').forEach((e) => fit.observe(e)); }

/** One soot picture on a scrap of bone. `var(--cut)` is the scrap showing through. */
const HOLE = 'fill="var(--cut,#f1e6cc)"', LINE = 'fill="none" stroke="var(--cut,#f1e6cc)"';
const COAT = `<path d="M17 3h14l12 8 2 17-7 1-1-8v24H11V21l-1 8-7-1 2-17z"/><path d="M24 9v36" ${LINE} stroke-width="2"/><path d="M14 30h7v7h-7zM28 17h6v6h-6z" ${HOLE}/>`;
const CLEAVER = `<path d="M3 6h31l3 4-3 3 3 3v11H14l-3-3-3 2-5-4z"/><path d="M32 29h6l7 13-6 4z"/><circle cx="30" cy="12" r="2.4" ${HOLE}/>`;
const LAMP = `<path d="M19 8a5 5 0 0 1 10 0h-3a2 2 0 0 0-4 0zM14 10h20l3 7H11zM13 19h22l-2 18H15zM12 39h24v4H12z"/><path d="M24 22c5 6 4 12 0 13-4-1-5-7 0-13z" ${HOLE}/>`;
const SACK = `<path d="M15 3l5 4 4-4 4 4 5-4-3 11H18zM17 17h14c8 6 12 13 12 19 0 7-7 10-19 10S5 43 5 36c0-6 4-13 12-19z"/>`;
export type Glyph = SkillId | GearId | JobId | LoadId | 'core' | 'boss';
const G: Record<Glyph, string> = {
  fight: `<path d="M12 9c4-5 8-3 9 0 3-3 7-2 8 1 3-2 7 0 7 4 4 0 6 3 5 8l-3 12v11H15V34C8 31 5 25 7 19c1-4 3-6 5-10z"/><path d="M21 9l1 10M29 10v9M36 14l-2 7M9 23c5-3 12-3 15 1s-1 8-6 7" ${LINE} stroke-width="2.4"/>`,
  forage: `<path d="M2 25C9 13 22 11 33 21l12-9-3 13 4 12-13-7C22 39 9 37 2 25z"/><circle cx="12" cy="23" r="2.8" ${HOLE}/><path d="M19 17c4 5 4 11 0 16" ${LINE} stroke-width="2.4"/>`,
  dig: '<path d="M3 17C13 5 31 1 46 9l-1 5c-6-2-11-2-15-1l4 5-5 5-6-6C15 20 9 21 5 23z"/><path d="M21 17l6 6L10 45l-7-6z"/>',
  tinker: '<path d="M13 5h21l9 8-4 4-6-4v7H13z"/><path d="M19 20h9l2 25h-13z"/>',
  core: LAMP, lantern: LAMP, blade: CLEAVER, coat: COAT, cleaver: CLEAVER, sack: SACK,
  junk: `<path d="M8 3h11l1 17 11 5c4 2 5 5 4 9H6z"/><path d="M8 26h11" ${LINE} stroke-width="2.4"/><path d="M31 3l12 3-3 14-9-2z"/><path d="M3 37l42 2-4 7H8z"/>`,
  spade: '<path d="M39 1l8 8-4 4-2-2-14 14-4-4L37 7l-2-2z"/><path d="M17 17l14 14-9 12C16 47 8 47 2 46 1 40 1 32 5 26z"/>',
  hook: '<path d="M44 1l3 3-25 26-4-4z"/><path d="M20 22l6 6-3 4c4 5 1 13-7 14C7 47 1 40 3 31l6 2c-1 5 2 8 6 7 3-1 4-4 1-6l-5-5z"/><path d="M15 26L2 17l5 14z"/>',
  sock: `<path d="M18 1l12 2-2 20 13 9c6 5 5 14-3 14-12 1-24-2-26-11C11 27 17 13 18 1z"/><path d="M17 9l12 2M15 17l13 2" ${LINE} stroke-width="2.6"/><circle cx="25" cy="35" r="4.4" ${HOLE}/><circle cx="35" cy="38" r="3.6" ${HOLE}/>`,
  club: '<path d="M4 47l-4-4 18-21C17 12 25 2 35 1c8 0 13 6 12 13-1 10-11 17-21 16z"/><path d="M19 8l-9-6 5 11zM14 20L3 17l9 8zM44 25l2 11-8-8zM31 31l-1 12-5-11zM28 3l1-3 4 2z"/>',
  pick: '<path d="M3 17C13 5 31 1 46 9l-1 5c-6-2-11-2-15-1l4 5-5 5-6-6C15 20 9 21 5 23z"/><path d="M21 17l6 6L10 45l-7-6z"/>',
  fish: `<path d="M47 3L36 20C32 34 22 42 5 45l-4-3 7-4-6-3C6 20 15 12 28 11z"/><path d="M33 3l11 11 3-11z"/><circle cx="12" cy="33" r="2.4" ${HOLE}/><path d="M18 26c4 2 6 5 6 9" ${LINE} stroke-width="2.4"/>`,
  grave: `<path d="M16 3h13l6 6v23H11V9z"/><path d="M20 10h4v4h4v4h-4v8h-4v-8h-4v-4h4z" ${HOLE}/><path d="M2 46c2-8 9-12 22-12s20 4 22 12z"/>`,
  reel: `<path d="M30 2h6v17c0 14-5 26-16 26C10 45 4 38 4 28l-3 2L8 15l10 12-6-1c0 7 3 11 8 11 7 0 10-7 10-18z"/><path d="M40 6l7 7-7 7zM40 24l7 7-7 7z"/>`,
  change: `<circle cx="15" cy="33" r="13"/><circle cx="33" cy="14" r="11"/><path d="M12 26h6v14h-6zM30 8h6v12h-6z" ${HOLE}/><path d="M34 31l12-4-3 8 4 6-12 2z"/>`,
  bonk: `<path d="M2 13l13 4c5-6 13-6 18 0l13-4-9 14c0 10-7 16-13 16S11 37 11 27z"/><path d="M15 25l7 3-6 2zM33 25l-7 3 6 2zM16 35h16l-3 3-2-2-3 3-3-3-2 2z" ${HOLE}/><path d="M24 1l2 6h-4zM12 3l5 5-4 1zM36 3l-5 5 4 1z"/>`,
  kindle: `<path d="M17 21h14v5c5 2 6 5 6 8v11H11V34c0-3 1-6 6-8z"/><path d="M24 1c1 5 8 7 6 14-1 3-3 4-6 4s-6-2-6-6c0-3 3-4 3-7 2 1 3 2 3 4 1-3 1-6 0-9z"/><path d="M15 34h18v4H15z" ${HOLE}/>`,
  guard: `<path fill-rule="evenodd" d="M24 3a21 21 0 1 1 0 42 21 21 0 0 1 0-42zm0 5a16 16 0 1 0 0 32 16 16 0 0 0 0-32z"/><circle cx="24" cy="24" r="13"/><path d="M19 19h10v3l-3 2v5h-4v-5l-3-2zM33 9l4 7-6-2z" ${HOLE}/>`,
  gale: `<path d="M4 20L30 6c8 0 13 7 13 18S38 42 30 42L4 28z"/><path d="M27 12l3 24M20 15l2 18M34 11l2 26" ${LINE} stroke-width="2.6"/>`,
  snack: '<path d="M6 40L42 8M8 26l12 13M17 18l12 13M26 10l12 13" stroke="currentColor" stroke-width="5"/>',
  sand: '<path d="M5 25l12-3 5 4 9-1c4 0 4 5 0 6l12-5c4-1 5 3 2 5L29 43H15l-10-4z"/><circle cx="19" cy="14" r="3.4"/><circle cx="29" cy="17" r="2.6"/><circle cx="27" cy="7" r="3"/><circle cx="37" cy="12" r="3.4"/><circle cx="39" cy="3" r="2.2"/>',
  frost: '<path d="M3 30C3 12 13 4 24 4s21 8 21 26l-6-7-3 9-5-9-4 10h-6l-4-10-5 9-3-9z"/><path d="M3 34h42v5H3zM19 41h10v5H19z"/>',
  frenzy: `<path d="M9 13l-7-6 9 1-3-7 9 6h14l9-6-3 7 9-1-7 6 3 13-6 17H12L6 26z"/><path d="M13 17l8 5-7 3zM35 17l-8 5 7 3z" ${HOLE}/><path d="M14 31h20l-2 8H16z" ${HOLE}/><path d="M20 30v9M24 30v9M28 30v9" stroke="currentColor" stroke-width="2"/>`,
  coals: `<path d="M9 23h30l3 7-5 15H11L6 30z"/><path d="M15 29l6 3-2 7-6-3zM27 31l7-2-1 8-6 1z" ${HOLE}/><path d="M14 20c-4-6 3-8 1-14 5 3 7 8 4 14zM24 20c-4-8 4-10 2-19 7 6 8 13 4 19zM34 20c-1-4 3-6 2-10 5 4 5 8 2 10z"/>`,
  skulls: `<path d="M24 14c12 0 18 7 18 15 0 5-3 8-6 9v7H12v-7c-3-1-6-4-6-9 0-8 6-15 18-15z"/><path d="M12 27l9 2-2 6-7-1zM36 27l-9 2 2 6 7-1zM24 34l2 5h-4zM18 41h2v4h-2zM23 41h2v4h-2zM28 41h2v4h-2z" ${HOLE}/><path d="M8 3l4 7-5-3zM22 1h4l-1 9h-2zM40 3l-4 7 5-3z"/>`,
  sharpen: `<path d="M44 3L15 26l7 8L45 12zM13 28l7 8-9 10-7-7z"/><path d="M40 8L20 28" ${LINE} stroke-width="2.4"/><path d="M28 38l4-4 1 6 7-1-5 4 4 4-7-1-3 3-1-6z"/>`,
  bite: '<path d="M2 5h44v11l-5 9-5-9-5 11-5-11h-4l-5 11-5-11-5 9-5-9zM2 43h44V34l-5-7-6 7-5-8-5 8h-2l-5-8-5 8-6-7-5 7z"/>',
  anchor: '<path fill-rule="evenodd" d="M24 2a7 7 0 0 1 3 13v3h10v6H27v14c6-1 10-4 11-8l-5 1 9-11 4 13-4-2c-2 9-9 15-18 15S8 40 6 31l-4 2 4-13 9 11-5-1c1 4 5 7 11 8V24H11v-6h10v-3a7 7 0 0 1 3-13zm0 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/>',
  rummage: `${SACK}<path d="M15 27h18l-3 11H18z" ${HOLE}/><path d="M21 38V27l-3-4 3-1 3 5 3-5 3 1-3 4v11z"/>`,
  boss: `<path d="M24 12c11 0 17 6 17 14 0 5-3 8-6 9l-1 10H14l-1-10c-3-1-6-4-6-9 0-8 6-14 17-14z"/><path d="M9 19C2 17 0 9 3 1c2 6 6 9 13 10zM39 19c7-2 9-10 6-18-2 6-6 9-13 10z"/><path d="M12 25l10 4-3 6-7-2zM36 25l-10 4 3 6 7-2zM24 34l2 5h-4zM18 40h2v5h-2zM23 41h2v4h-2zM28 40h2v5h-2z" ${HOLE}/>`,
};
export const glyph = (k: Glyph) => `<svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">${G[k]}</svg>`;

/** Three outlines for the discs, all cut clean. A skill always gets the same one. */
const SCRAPS = ['50% 0,83% 9%,100% 42%,94% 80%,62% 100%,22% 95%,0 62%,8% 20%', '36% 2%,78% 5%,100% 34%,97% 72%,70% 98%,28% 97%,2% 74%,3% 32%', '58% 0,92% 20%,100% 60%,80% 92%,42% 100%,10% 82%,0 44%,20% 10%'];
const KEYS = Object.keys(G);
export const disc = (k: Glyph | null, cls = '') => `<span class="disc ${cls}"><i style="clip-path:polygon(${SCRAPS[Math.max(0, KEYS.indexOf(k ?? ''))  % 3]})">${k ? glyph(k) : ''}</i></span>`;

/** Ten strokes on a board, crossed off in fives. The tenth is gold. */
export const tally = (n: number) => `<svg class="marks" viewBox="0 0 150 34" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => {
  const five = i > 4 ? 78 : 0, k = i % 5, d = k === 4 ? `M${five + 1} 24L${five + 60} 7l2 5L${five + 3} 29z` : `M${five + 7 + k * 13} ${3 + (k % 2) * 2}l6-1 ${k % 2 ? 1 : -1} 28-5 1z`;
  return `<path d="${d}" fill="${i >= n ? '#4a4436' : i === 9 ? '#eab042' : '#b4cc3c'}"/>`;
}).join('')}</svg>`;

const noise = (s: number) => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };
/** The answer to a cast bursts out of the row. */
export const burst = () => `<svg class="burst" viewBox="0 0 126 126" aria-hidden="true"><path fill="currentColor" d="${path(Array.from({ length: 22 }, (_, i): Pt => { const a = (i / 22) * 6.283, r = i % 2 ? 30 : 46 + noise(i) * 16; return [63 + Math.cos(a) * r, 63 + Math.sin(a) * r]; }))}"/></svg>`;
const EDGE = 'M0 81V54L148 42V30L286 18V26L402 12V81Z';
/** The top of a panel: three big planks climbing to the right. */
export const edge = () => `<svg class="edge" viewBox="0 0 402 80" preserveAspectRatio="none" aria-hidden="true"><path d="${EDGE}" fill="#93ab2c" transform="translate(0 -8)"/><path d="${EDGE}" fill="${SOOT}"/></svg>`;
/** The slab of light the Merchant stands against. */
export const shard = () => `<svg class="shard" viewBox="0 0 240 260" preserveAspectRatio="none" aria-hidden="true"><path d="M0 260L64 26L108 18L44 260Z" fill="#b4cc3c"/><path d="M50 260L112 14L240 -4V260Z" fill="#f1e6cc"/><path d="M50 260L112 14L118 13L56 260Z" fill="${SOOT}"/></svg>`;
/** Painted letter by letter to a set beat. For names of a word or two; sentences stay level. */
export const sign = (t: string) => `<h2 aria-label="${t}">${[...t].map((c, i) => (c === ' ' ? '<i></i>' : `<span aria-hidden="true" style="rotate:${[-3, 3, -2, 4, -4][i % 5]}deg;translate:0 ${[0, -3, 3, -2, 2][i % 5]}px${i ? '' : ';font-size:1.28em'}">${c}</span>`)).join('')}</h2>`;

const calm = matchMedia('(prefers-reduced-motion: reduce)');
/** Boards slam across the screen, `then` happens behind them, and they drop. Kept for the big moments. */
export function slam(host: HTMLElement, then: () => void) {
  if (calm.matches) { then(); return; }
  host.innerHTML = `<div>${['#16130f', '#b4cc3c', '#f1e6cc', '#16130f', '#b4cc3c', '#93ab2c', '#16130f'].map((c, i) => `<svg style="--i:${i};--d:${i % 2 ? 1 : -1}" viewBox="0 0 400 100" preserveAspectRatio="none"><path d="${path(i % 2 ? [[0, 0], [400, 6], [400, 100], [0, 92]] : [[0, 4], [400, 0], [400, 94], [0, 100]])}" fill="${c}"/></svg>`).join('')}</div>`;
  host.className = 'slam';
  const drop = () => { host.className = 'drop'; setTimeout(() => { host.className = ''; host.replaceChildren(); }, 430); };
  setTimeout(() => {
    then();
    // what is behind them may need a moment, the first time. They stay shut until the picture is moving again.
    let n = 0, was = performance.now();
    const look = () => { const now = performance.now(), gap = now - was; was = now; if ((++n > 2 && gap < 50) || n > 3) drop(); else requestAnimationFrame(look); };
    requestAnimationFrame(look);
  }, 360);
}
