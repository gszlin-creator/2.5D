/** The scroll that names a skill: weathered parchment in clear pixels, the size of the picture's own, and on it a fat, smooth
    blackletter script with a red initial, in ink that has bled a little. It is painted once for each name and size, and only slid open after that. Never a red field:
    that is a foe's warning. */

const FONT = '"Underdeep Blackletter", Grenze, serif', INK = '#1a120c', RED = '#a01a14', GOLD = '#c48a1e';
type C = CanvasRenderingContext2D;
type Dice = (from?: number, to?: number) => number;
/** The same marks each time for the same name. */
function dice(text: string): Dice {
  let s = 2166136261; for (const c of text) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return (from = 0, to = 1) => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return from + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (to - from); };
}
function sheet(w: number, h: number): [HTMLCanvasElement, C] { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return [c, c.getContext('2d')!]; }
const blot = (g: C, x: number, y: number, r: number, rgb: string, a: number) => { const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, `rgba(${rgb},${a})`); f.addColorStop(0.6, `rgba(${rgb},${a * 0.6})`); f.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); };

const TORN = '#20140b';
const PW = 640, PH = 160; let skin: HTMLCanvasElement | undefined, wear: HTMLCanvasElement | undefined;
/** One hide, painted once. Every scroll is cut from a different part of it. */
function hide() {
  if (skin) return skin; const [c, g] = sheet(PW, PH), r = dice('hide'); g.fillStyle = '#efdcb0'; g.fillRect(0, 0, PW, PH);
  for (let i = 0; i < 150; i++) blot(g, r(0, PW), r(0, PH), r(12, 60), r() < 0.55 ? '150,104,52' : '255,243,208', r(0.05, 0.2));
  // damp once stood on it, and left rings
  for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(116,72,30,${r(0.1, 0.22)})`; g.lineWidth = r(1, 2.4); g.beginPath(); g.ellipse(r(0, PW), r(0, PH), r(14, 40), r(10, 28), r(0, 3), 0, r(3, 6.3)); g.stroke(); }
  for (let i = 0; i < 700; i++) { const x = r(0, PW), y = r(0, PH), l = r(3, 16); g.strokeStyle = r() < 0.6 ? `rgba(108,68,30,${r(0.05, 0.22)})` : `rgba(255,248,222,${r(0.1, 0.3)})`; g.lineWidth = r(0.4, 1); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + r(-2, 2)); g.stroke(); }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(84,48,20,${r(0.15, 0.5)})`; g.beginPath(); g.arc(r(0, PW), r(0, PH), r(0.4, 1.5), 0, 7); g.fill(); }
  return skin = c;
}
/** Where the pen ran dry and the ink has flaked: taken out of the lettering. */
function flakes() {
  if (wear) return wear; const [c, g] = sheet(PW, PH), r = dice('flakes');
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(0,0,0,${r(0.35, 0.95)})`; g.beginPath(); g.ellipse(r(0, PW), r(0, PH), r(0.4, 2.2), r(0.3, 0.9), r(-0.7, -0.2), 0, 7); g.fill(); }
  for (let i = 0; i < 26; i++) blot(g, r(0, PW), r(0, PH), r(10, 34), '0,0,0', r(0.1, 0.34));
  return wear = c;
}
/** A stroke of the pen that swells in the middle. */
function pen(g: C, p: number[], fat: number, colour: string) {
  g.fillStyle = colour; const [x0, y0, x1, y1, x2, y2, x3, y3] = p;
  for (let i = 0; i <= 400; i++) { const t = i / 400, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; g.beginPath(); g.arc(a * x0 + b * x1 + c * x2 + d * x3, a * y0 + b * y1 + c * y2 + d * y3, fat * (0.22 + 0.78 * Math.sin(Math.PI * t) ** 1.5), 0, 7); g.fill(); }
}

/** The tones of the hide, dark to light, and the gold of its rules. */
const TONES = ['#20140b', '#4c2e16', '#77502a', '#a17a45', '#c4a066', '#dcc08a', '#ecd8a8', '#f8ebc6', GOLD].map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
/** Every pixel takes the nearest of those tones, and is either there or not. */
function flat(c: HTMLCanvasElement, g: C) {
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) { d[i + 3] = 0; continue; }
    let best = TONES[0], least = Infinity; for (const t of TONES) { const n = (t[0] - d[i]) ** 2 + (t[1] - d[i + 1]) ** 2 + (t[2] - d[i + 2]) ** 2; if (n < least) { least = n; best = t; } }
    d[i] = best[0]; d[i + 1] = best[1]; d[i + 2] = best[2]; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
}
/** The same, with each of its pixels a square of px. */
function enlarge(c: HTMLCanvasElement, px: number): [HTMLCanvasElement, C] { const [b, g] = sheet(c.width * px, c.height * px); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, b.width, b.height); return [b, g]; }

export interface Scroll { sheet: HTMLCanvasElement; ends: [HTMLCanvasElement, HTMLCanvasElement]; w: number; h: number; end: number }
const kept = new Map<string, Scroll>();

/** em: the size of the script in CSS pixels. cell: the size of one of the picture's pixels. All sizes given back are CSS pixels too. */
export function scroll(text: string, em: number, cell: number, dpr: number): Scroll {
  const id = `${text}|${em}|${cell}|${dpr}`, had = kept.get(id); if (had) return had;
  const r = dice(text), e = em * dpr, px = Math.max(1, Math.round(cell * dpr)), H = Math.round((e * 1.86) / px) * px, base = e * 1.2, font = `${e}px ${FONT}`;
  const [, m] = sheet(1, 1); m.font = font; const first = m.measureText(text[0]).width, wide = m.measureText(text).width, pad = e * 0.62, W = Math.ceil((wide + pad * 2) / px) * px, end = Math.round((e * 0.5) / px / 2) * 2 * px;
  const [c, g] = enlarge(hideOf(W / px, H / px, e / px, r), px);

  // the ink, on a sheet of its own so that it can be worn and smudged
  const [ic, ig] = sheet(W, H); ig.font = font; ig.lineJoin = 'round';
  const write = (s: string, x: number, colour: string, fat: number) => { ig.fillStyle = ig.strokeStyle = colour; ig.lineWidth = e * fat; ig.strokeText(s, x, base); ig.fillText(s, x, base); };
  // the scribe's flourish, from under the initial to a curl past the last letter
  const x0 = pad, x1 = pad + wide; pen(ig, [x0 - e * 0.3, base - e * 0.3, x0 - e * 0.42, base + e * 0.5, x0 + wide * 0.3, base + e * 0.34, x0 + wide * 0.55, base + e * 0.27], e * 0.032, RED);
  pen(ig, [x1 - e * 0.5, base + e * 0.27, x1 + e * 0.5, base + e * 0.36, x1 + e * 0.5, base - e * 0.32, x1 + e * 0.16, base - e * 0.16], e * 0.03, RED);
  write(text.slice(1), x0 + first, INK, 0.03); write(text[0], x0 + e * 0.045, GOLD, 0.045); write(text[0], x0, RED, 0.045);
  ig.globalCompositeOperation = 'destination-out'; const fk = Math.max(H / PH, W / PW, dpr); ig.drawImage(flakes(), -r(0, PW * fk - W), -r(0, PH * fk - H), PW * fk, PH * fk);

  // bled a little into the hide, and one light smear from a careless thumb
  g.save(); g.shadowColor = 'rgba(48,22,8,.4)'; g.shadowBlur = e * 0.07; g.drawImage(ic, 0, 0); g.restore();
  const [sc, sg] = sheet(W, H), n = 12; for (let i = n; i > 0; i--) { sg.globalAlpha = 0.09 * (1 - i / (n + 1)) + 0.015; sg.drawImage(ic, (i / n) * e * 0.4, (-i / n) * e * 0.07); }
  const [mc, mg] = sheet(W, H); blot(mg, x0 + first + r(0.35, 0.9) * (wide - first), base - e * r(0.15, 0.45), e * 0.6, '0,0,0', 0.8);
  sg.globalAlpha = 1; sg.globalCompositeOperation = 'destination-in'; sg.drawImage(mc, 0, 0); g.drawImage(sc, 0, 0); g.drawImage(ic, 0, 0);
  for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(26,18,12,${r(0.5, 0.9)})`; g.beginPath(); g.arc(r(pad * 0.6, W - pad * 0.6), r() < 0.5 ? r(0.28, 0.45) * e : r(1.38, 1.56) * e, e * r(0.008, 0.032), 0, 7); g.fill(); }

  const out: Scroll = { sheet: c, ends: [0, 1].map(() => enlarge(roll(e / px, H / px, end / px, r), px)[0]) as Scroll['ends'], w: W / dpr, h: H / dpr, end: end / dpr };
  if (kept.size > 40) kept.delete(kept.keys().next().value!); kept.set(id, out); return out;
}
/** The sheet, torn along both long sides. Here and in roll every size is in the scroll's own pixels. */
function hideOf(W: number, H: number, e: number, r: Dice) {
  const [c, g] = sheet(W, H), pad = e * 0.62;
  const tear = (y: number, way: number) => { const n = Math.ceil(W / (e * 0.09)), out: number[][] = []; let low = 0; for (let i = 0; i <= n; i++) { low = low * 0.75 + r(-1, 1) * e * 0.026; const nick = r() < 0.05 ? e * r(0.06, 0.12) : 0; out.push([(i / n) * W, y + way * (Math.abs(low) + nick)]); } return out; };
  const top = tear(e * 0.1, 1), foot = tear(H - e * 0.1, -1).reverse(), edge = new Path2D(); [...top, ...foot].forEach(([x, y], i) => (i ? edge.lineTo(x, y) : edge.moveTo(x, y))); edge.closePath();
  g.save(); g.clip(edge); const k = Math.max(H / PH, W / PW, 0.6); g.drawImage(hide(), -r(0, PW * k - W), -r(0, PH * k - H), PW * k, PH * k);
  for (const [w, a] of [[0.4, 0.1], [0.24, 0.22]]) { g.strokeStyle = `rgba(74,38,14,${a})`; g.lineWidth = e * w; g.stroke(edge); }
  // where it curls away under the rolled ends
  for (const x of [0, W]) { const f = g.createLinearGradient(x, 0, x ? W - e * 0.7 : e * 0.7, 0); f.addColorStop(0, 'rgba(60,32,12,.75)'); f.addColorStop(1, 'rgba(60,32,12,0)'); g.fillStyle = f; g.fillRect(0, 0, W, H); }
  g.fillStyle = GOLD; for (const y of [Math.round(e * 0.24), H - 1 - Math.round(e * 0.24)]) g.fillRect(0, y, W, 1);
  // creases
  for (let i = 0, n = Math.round(W / (e * 2.6)); i < n; i++) { const x = Math.round(r(pad, W - pad)); g.fillStyle = 'rgba(82,46,18,.3)'; g.fillRect(x, 0, 1, H); g.fillStyle = 'rgba(255,248,224,.35)'; g.fillRect(x + 1, 0, 1, H); }
  g.restore(); g.strokeStyle = TORN; g.lineWidth = 1.3; g.stroke(edge); flat(c, g); return c;
}
/** A rolled end, with the turns of the hide showing at the top and bottom. */
function roll(e: number, H: number, w: number, r: Dice) {
  const [c, g] = sheet(w, H), a = e * 0.07, x = e * 0.05, body = new Path2D(); body.moveTo(x, a * 1.6);
  for (let i = 0; i <= 8; i++) body.lineTo(x + (i / 8) * (w - x * 2), a + Math.sin((i / 8) * Math.PI) * -e * 0.03 + r(0, 0.025) * e); for (let i = 8; i >= 0; i--) body.lineTo(x + (i / 8) * (w - x * 2), H - a + Math.sin((i / 8) * Math.PI) * e * 0.03 - r(0, 0.04) * e); body.closePath();
  g.save(); g.clip(body); const k = Math.max(0.6, H / PH); g.drawImage(hide(), -r(0, PW * k - w), -r(0, PH * k - H), PW * k, PH * k);
  const f = g.createLinearGradient(x, 0, w - x, 0); for (const [at, colour] of [[0, 'rgba(50,26,10,.85)'], [0.24, 'rgba(90,50,20,.25)'], [0.42, 'rgba(255,246,214,.5)'], [0.62, 'rgba(120,74,32,.2)'], [1, 'rgba(40,20,8,.9)']] as const) f.addColorStop(at, colour); g.fillStyle = f; g.fillRect(0, 0, w, H);
  g.strokeStyle = 'rgba(60,30,12,.8)'; g.lineWidth = e * 0.025; for (const y of [a, H - a]) for (const s of [0.16, 0.09]) { g.beginPath(); g.ellipse(w / 2, y, e * s, e * s * 0.42, 0, 0, 7); g.stroke(); }
  g.strokeStyle = 'rgba(74,38,14,.6)'; g.lineWidth = e * 0.05; g.stroke(body);
  g.fillStyle = GOLD; for (const y of [Math.round(e * 0.24), H - 1 - Math.round(e * 0.24)]) g.fillRect(0, y, w, 1);
  g.restore(); g.strokeStyle = TORN; g.lineWidth = 1.3; g.stroke(body); flat(c, g); return c;
}
let turn = 0;
/** Fetches the script and paints these ahead of the fight, one at a time, so that no skill has to wait for its scroll. */
export async function ready(all: [text: string, em: number][], cell: number, dpr: number) {
  const mine = ++turn; await document.fonts.load('30px "Underdeep Blackletter"'); kept.clear();
  for (const [text, em] of all) { await new Promise((done) => setTimeout(done, 120)); if (mine !== turn) return; scroll(text, em, cell, dpr); }
}
