import { Sheet, hash, ramp } from '../look/dots';

/* Everything the book's pieces are made of, drawn once in square dots and handed to book.css as pictures. Each piece is a small plaque
   whose corners stay as they are while its middle stretches, so one drawing does for a button and for a whole page. */
const [INK, DEEP, CREAM, BRASS, GOLD, BRIGHT, WHITE, LIP] = ramp('060d0c 0b1f1b f8e8c0 7a4e1a d6a038 ffdf8a fff6dc e2c98e');
/** What each level is made of: its face, its shade, its rule and its light. 1 lacquer, 2 oak, 3 velvet, 4 night. */
export const LEVELS = ['14382f 0b1f1b 2c6a56 79b896', '46290f 26170b 8a5a26 e0a83e', '4a1a2f 250c18 913d58 ea8592', '19245c 0a0f2b 4558aa 94aaf6'].map(ramp);
/** Each dot of a picture, in picture dots, so that it stays sharp on a phone's finer screen. */
const DOT = 4, MID = 4;

const url = (s: Sheet, k = DOT) => {
  const small = document.createElement('canvas'), big = document.createElement('canvas'); s.to(small); big.width = s.w * k; big.height = s.h * k;
  const c = big.getContext('2d')!; c.imageSmoothingEnabled = false; c.drawImage(small, 0, 0, big.width, big.height); return `url(${big.toDataURL()})`;
};
/** A plaque with scooped corners: f says what a dot is, from how deep in it lies and how far that is from the nearest corner's scoop. */
const plaque = (r: number, f: (deep: number, x: number, y: number, n: number) => number, n = 8 * 2 + MID) => new Sheet(n, n).fill((x, y) => {
  const scoop = Math.min(...[[0, 0], [n, 0], [0, n], [n, n]].map(([a, b]) => Math.hypot(x + 0.5 - a, y + 0.5 - b))) - r, d = Math.floor(Math.min(x, y, n - 1 - x, n - 1 - y, scoop)); return scoop < 0 ? 0 : f(d, x, y, n);
});
/** A rule one dot wide, some way in, with a stud where each corner is scooped out of it. */
const ruled = (edge: number, face: number, rule: number, at = 2, foot = 0) => plaque(3.4, (d, _x, y, n) => (d === 0 ? edge : d === at ? rule : foot && y >= n - 3 ? foot : face));
const folder = (face: number, rule: number) => { const n = 20; return new Sheet(n, n).fill((x, y) => { const e = Math.min(x, n - 1 - x), lean = y < 6 ? Math.ceil((6 - y) * 0.7) : 0, d = Math.min(e - lean, y); return d < 0 ? 0 : d === 0 ? INK : d === 1 ? rule : face; }); };
/** Cloth hung from a rod, forked at the foot: whatever it is on takes him somewhere. */
const pennant = (face: number, rule: number, rod: number, hem: number) => { const w = 34, h = 26; return new Sheet(w, h).fill((x, y) => {
  if (y < 3) return y === 0 || x === 0 || x === w - 1 || y === 2 ? INK : rod; const e = Math.min(x - 1, w - 2 - x), foot = h - 7 + Math.abs(x - (w - 1) / 2) / (w / 2) * 6, d = Math.min(e, foot - y); return d < 0 ? 0 : d < 1 ? INK : d >= 3 && d < 4 ? rule : d < 3 && y > h - 9 ? hem : face; }); };

let hung = false;
/** Puts every picture where book.css can find it. Safe to call again. */
export function hang() {
  if (hung) return; hung = true; const out: string[] = [], put = (name: string, s: Sheet) => out.push(`--${name}:${url(s)}`);
  LEVELS.forEach(([face, shade, rule, light], i) => {
    const n = i + 1; put(`wood${n}`, ruled(INK, face, rule, 2, shade)); put(`next${n}`, plaque(3.4, (d) => (d === 0 ? INK : d === 1 ? BRIGHT : d === 2 ? GOLD : face)));
    put(`shut${n}`, plaque(3.4, (d, x, y) => (d === 0 ? INK : d === 2 && (x + y) % 4 < 2 ? face : shade))); put(`plain${n}`, ruled(INK, face, light, 1, shade)); put(`folder${n}`, folder(face, rule));
  });
  put('paper', plaque(3.4, (d, x, y, n) => (d === 0 ? INK : d === 2 ? LIP : y >= n - 3 ? LIP : CREAM))); put('paperon', plaque(3.4, (d) => (d === 0 ? INK : d === 1 ? GOLD : d === 2 ? BRASS : CREAM))); put('paperpick', plaque(3.4, (d) => (d === 0 ? INK : d < 3 ? GOLD : d === 3 ? BRASS : CREAM)));
  put('gold-plaque', plaque(2.6, (d, _x, y, n) => (d === 0 ? INK : y >= n - 3 ? BRASS : d === 1 ? BRIGHT : GOLD))); put('line', plaque(2.6, (d) => (d === 1 ? BRASS : d === 0 ? 0 : WHITE))); put('night', plaque(3.4, (d) => (d === 0 || d === 2 ? INK : d === 1 || d === 4 ? GOLD : d === 3 ? INK : DEEP)));
  put('folderon', folder(CREAM, BRIGHT)); put('cloth', pennant(GOLD, BRASS, BRIGHT, GOLD)); put('clothon', pennant(CREAM, GOLD, GOLD, LIP)); put('clothoff', pennant(LEVELS[0][1], LEVELS[0][2], LEVELS[0][2], LEVELS[0][1]));
  // the hem of the strip across the top of a page: small gold swags
  put('hem', new Sheet(12, 5).fill((x, y) => { const d = Math.abs(x - 5.5), low = 4 - (d * d) / 11; return y === 0 ? INK : y < low - 1 ? GOLD : y < low ? BRASS : d > 4.6 && y < 4 ? BRIGHT : 0; }));
  // the glass that finds things
  put('glass', new Sheet(13, 13).fill((x, y) => { const d = Math.hypot(x - 4.5, y - 4.5), on = x - y; return d < 3 ? (x + y < 7 ? WHITE : CREAM) : d < 5 ? INK : x > 7 && y > 7 && Math.abs(on) < 2 ? INK : 0; }));
  // what each level's page is covered with
  const [groove, lit] = ramp('081814 0f2823'), [dark, grain] = ramp('1b0f06 301d0e'), [seam, sheen, stud] = ramp('1a0710 32121f 7a3049'), [far, near] = ramp('26357a 7f92de');
  put('stuff1', new Sheet(24, 8).fill((x) => (x === 0 ? groove : x === 1 ? lit : 0)));
  put('stuff2', new Sheet(96, 40).fill((x, y) => { const q = Math.floor(y / 20), v = y % 20; if (v === 0) return dark; if (v === 1) return grain; if ((x + q * 41) % 96 === 0) return dark; const wave = Math.round(Math.sin((x / 96) * Math.PI * 2 + q) * 1.4); return (v + wave) % 6 === 0 && hash(x >> 3, y, q) > 0.35 ? (hash(x >> 4, y) > 0.5 ? dark : grain) : 0; }));
  put('stuff3', new Sheet(24, 24).fill((x, y) => { const a = (x + y) % 24, b = (x - y + 24) % 24; return a === 0 && b === 0 ? stud : a === 0 || b === 0 ? seam : a === 1 || b === 1 ? sheen : 0; }));
  put('stuff4', new Sheet(72, 72).fill((x, y) => (hash(x, y, 9) > 0.996 ? near : hash(x, y, 4) > 0.991 ? far : 0)));
  const e = document.createElement('style'); e.textContent = `:root{${out.join(';')}}`; document.head.append(e);
}
