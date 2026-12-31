import { Sheet, hash, ramp } from './look/dots';
import { type Glyph, disc } from './kit';

/* A tree seen from underneath. This file only draws: it knows nothing of rules or fights, so anything made of knots can use it. */
export interface Node {
  id: string; name: string; ico: Glyph; /** Across: -1 left, 0 middle, 1 right. Down: rows from the top. */ x: number; y: number; needs: string[];
  steps: number; taken: number; big?: boolean;
  /** Whether the next step could be taken, points aside. */
  open: boolean; /** On the way to what he is saving for. */ way?: boolean; aim?: boolean;
}
const [INK, , BOTTLE, SAGE, VERDI, CREAM] = ramp('060d0c 0b1f1b 14382f 2c6a56 79b896 f8e8c0'), [BRASS, GOLD, BRIGHT] = ramp('7a4e1a d6a038 ffdf8a');
const make = <T extends HTMLElement>(h: string) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild as T; };
const full = (n?: Node) => !!n && n.taken >= n.steps;

/** One root from a to b: it leaves going down, wanders, and arrives going down, with hairs along it. lit: 2 is taken, 1 is where he is heading. */
function rootlet(s: Sheet, x0: number, y0: number, x1: number, y1: number, fat: number, lit: number, seed: number, thin = 1) {
  const [dark, mid, light] = lit === 2 ? [BRASS, GOLD, BRIGHT] : lit ? [SAGE, VERDI, CREAM] : [BOTTLE, SAGE, SAGE], n = Math.max(8, Math.round(Math.hypot(x1 - x0, y1 - y0) / 1.5)), pts: [number, number, number][] = [];
  for (let i = 0; i <= n; i++) { const u = i / n, v = u * u * (3 - 2 * u), w = Math.sin(u * Math.PI), y = y0 + (y1 - y0) * u, x = x0 + (x1 - x0) * v + w * (Math.sin(y / 11 + seed) * 5 + Math.sin(y / 4.7 + seed * 3) * 1.6); pts.push([x, y, fat * (1 - (1 - thin) * u) * (0.86 + 0.14 * Math.sin(y / 6 + seed))]); }
  const hairs = new Sheet(s.w, s.h);
  for (let i = 7; i < n - 6; i += 9) { const [x, y] = pts[i], d = hash(i, seed, 3) < 0.5 ? -1 : 1, l = 6 + hash(i, seed, 4) * 13; let a = Math.PI / 2 - d * 0.9; let X = x, Y = y; for (let k = 0; k < l; k++) { a += d * 0.05; X += Math.cos(a) * 1; Y += Math.sin(a); hairs.set(X, Y, dark); if (k < l * 0.5) hairs.set(X + 1, Y, dark); } }
  s.stamp(hairs);
  for (const [k, c] of [[2, INK], [0, dark]] as const) for (const [x, y, f] of pts) { const r = f / 2 + k; s.fill((a, b) => (Math.hypot(a + 0.5 - x, b + 0.5 - y) <= r ? c : 0), x - r - 1, y - r - 1, x + r + 2, y + r + 2); }
  for (const [x, y, f] of pts) { for (let a = 0; a < f * 0.55; a++) s.set(x - f * 0.35 + a, y, mid); if (f > 4) s.set(x - f * 0.3, y, light); }
}

const ROW = 112, HEAD = 26, R = 30;
/** One root, as wide as there is room for and as long as it needs to be. door: a strip across it, above a row. */
export function drawRoot(width: number, nodes: Node[], picked: string | null, onPick: (id: string) => void, door?: { at: number; el: HTMLElement }) {
  const gap = door ? 62 : 0, at = new Map(nodes.map((n) => [n.id, n])), rows = Math.max(...nodes.map((n) => n.y)) + 1, H = HEAD + rows * ROW + gap + 46, side = Math.min(width * 0.335, 150);
  const X = (n: Node) => Math.round(width / 2 + n.x * side), Y = (n: Node) => HEAD + n.y * ROW + R + (door && n.y >= door.at ? gap : 0);
  const e = make<HTMLDivElement>(`<div class="root" style="height:${H}px"><canvas class="px"></canvas></div>`), s = new Sheet(width, H);
  const links = nodes.flatMap((n) => n.needs.map((k) => [at.get(k)!, n] as const)), lit = ([a, b]: readonly [Node, Node]) => (full(a) && b.taken ? 2 : (full(a) || a.way) && b.way ? 1 : 0);
  for (const n of nodes.filter((q) => !q.needs.length)) rootlet(s, X(n) + 6, -12, X(n), Y(n), 13, n.taken ? 2 : n.way ? 1 : 0, 2, 0.7);
  links.sort((a, b) => lit(a) - lit(b)).forEach((l) => rootlet(s, X(l[0]), Y(l[0]) + 8, X(l[1]), Y(l[1]) - 8, 8.5 - l[1].y * 0.6, lit(l), l[0].x * 3 + l[1].x * 5 + l[1].y * 7, 0.8));
  // they do not stop there
  for (const n of nodes.filter((q) => !nodes.some((o) => o.needs.includes(q.id)))) for (const d of [-1, 0, 1]) rootlet(s, X(n) + d * 5, Y(n) + R, X(n) + d * 24, Y(n) + 98 + (d ? -14 : 6), 3.4, 0, n.x * 4 + d, 0.3);
  s.to(e.querySelector('canvas')!);
  for (const n of nodes) {
    const done = full(n), b = make<HTMLButtonElement>(`<button class="knot${done ? ' full' : n.open ? ' open' : ' shut'}${n.big ? ' big' : ''}${n.aim ? ' aim' : ''}" data-id="${n.id}" aria-pressed="${picked === n.id}" style="left:${X(n)}px;top:${Y(n)}px" aria-label="${n.name}, ${n.taken} of ${n.steps} steps">${disc(n.ico)}<span class="pips">${n.steps > 1 ? Array.from({ length: n.steps }, (_, i) => `<i class="${i < n.taken ? 'on' : ''}"></i>`).join('') : ''}</span><span class="nm">${n.name}</span></button>`);
    b.onclick = () => onPick(n.id); e.append(b);
  }
  if (door) { door.el.style.top = `${HEAD + door.at * ROW + 2}px`; e.append(door.el); }
  return e;
}

/** All of them at once, small. hit: the knots that answer what is being looked for. */
export function drawAll(width: number, roots: { id: string; name: string; note: string; nodes: Node[] }[], hit: Set<string> | null, onPick: (root: string) => void) {
  const H = 312, s = new Sheet(width, H), n = roots.length, col = width / n, e = make<HTMLDivElement>(`<div class="root all" style="height:${H + 44}px"><canvas class="px"></canvas></div>`);
  const Y = (y: number) => 62 + y * 44, X = (i: number, x: number, y: number) => { const c = col * (i + 0.5); return width / 2 + (c - width / 2) * (0.5 + 0.5 * Math.min(1, (y + 1.2) / 3.4)) + x * col * 0.27; };
  roots.forEach((r, i) => {
    const at = new Map(r.nodes.map((k) => [k.id, k])), any = r.nodes.some((k) => k.taken);
    rootlet(s, width / 2 + (i - (n - 1) / 2) * 9, -6, X(i, 0, 0), Y(0), 9, any ? 2 : 0, i * 2 + 1, 0.5);
    for (const lit of [false, true]) for (const k of r.nodes) for (const p of k.needs) { const a = at.get(p)!, on = full(a) && !!k.taken; if (on === lit) rootlet(s, X(i, a.x, a.y), Y(a.y), X(i, k.x, k.y), Y(k.y), 3.4 - k.y * 0.3, on ? 2 : (full(a) || a.way) && k.way ? 1 : 0, i + k.y * 3 + k.x, 0.8); }
  });
  roots.forEach((r, i) => { for (const k of r.nodes) {
    const x = X(i, k.x, k.y), y = Y(k.y), on = full(k), yes = hit?.has(k.id), r0 = (k.big ? 6.5 : 4.5) + (yes ? 2.5 : 0), dim = hit && !yes;
    s.fill((a, b) => { const q = Math.hypot(a + 0.5 - x, b + 0.5 - y); return q > r0 + 2 ? 0 : q > r0 ? INK : q > r0 - 1.8 ? (yes ? BRIGHT : dim ? BOTTLE : on ? GOLD : k.taken || k.open ? VERDI : SAGE) : yes ? CREAM : dim ? INK : on ? CREAM : k.taken ? GOLD : INK; }, x - r0 - 3, y - r0 - 3, x + r0 + 4, y + r0 + 4);
    if (yes) s.fill((a, b) => { const dx = Math.abs(a + 0.5 - x), dy = Math.abs(b + 0.5 - y); return Math.min(dx, dy) < 0.9 && Math.max(dx, dy) > r0 + 3 && Math.max(dx, dy) < r0 + 7 ? BRIGHT : 0; }, x - 16, y - 16, x + 17, y + 17);
  }
    const b = make<HTMLButtonElement>(`<button class="whole" style="left:${col * i}px;width:${col}px"><b>${r.name}</b><small>${r.note}</small></button>`); b.setAttribute('aria-label', `${r.name}, ${r.note}`); b.onclick = () => onPick(r.id); e.append(b); });
  s.to(e.querySelector('canvas')!); return e;
}
