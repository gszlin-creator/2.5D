import { expect, test } from 'vitest';
import { read, sheets } from '../tools/sheets.mjs';

/* Keeps every page on the shared pieces. The reasons are in GUIDELINE.md, under Interface. */
const book = read('src/ui/book/book.css'), guide = read('GUIDELINE.md');
const pages = Object.fromEntries(sheets().filter((f) => !/ui\/(book\/|look\/|style\.css)/.test(f)).map((f) => [f, read(f)]));
const code = Object.fromEntries(['src/ui/cabinet/cabinet.ts', 'src/ui/sack.ts', 'src/ui/trades.ts', 'src/ui/seek.ts'].map((f) => [f, read(f)]));
const plain = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const each = Object.entries(pages).map(([f, s]) => [f.replace('src/', ''), plain(s)] as const);

test('there are pages to look at', () => {
  expect(each.map(([f]) => f)).toEqual(expect.arrayContaining(['ui/cabinet/cabinet.css', 'ui/sack.css', 'ui/trades.css', 'stroll/walk.css']));
  for (const [f, s] of each) expect(s.length, f).toBeGreaterThan(200);
});
test.each(each)('%s only says where things go', (_f, s) => {
  expect(s.match(/@keyframes [\w-]+|border-image/g), 'movement and drawn edges belong in src/ui/book').toBeNull();
  expect(s.match(/#[0-9a-f]{6}\b/gi), 'colours come from the names at the top of book.css').toBeNull();
});
test.each([...each, ['ui/book/book.css', plain(book)] as const])('%s uses the agreed sizes of lettering', (_f, s) => {
  const sizes = [...s.matchAll(/font(?:-size)?: ?(?:[\w.]+ )??([\d.]+)px/g)].map((m) => +m[1]), known = [14, 15.5, 17, 20, 25, 37.5, 40, 60, 80];
  expect(sizes.filter((n) => !known.includes(n))).toEqual([]);
});
test('the cabinet keeps its rules to itself', () => {
  const flat = (r: string): string => { const t = r.replace(/\([^()]*\)/g, ''); return t === r ? r : flat(t); };
  const s = plain(pages['src/ui/cabinet/cabinet.css']).replace(/@media[^{]*\{/g, ''), loose = [...s.matchAll(/(?:^|[{}])\s*([^{}@]+)(?=\{)/g)].map((m) => m[1].trim()).filter((r) => !flat(r).split(',').every((x) => /#cab\b/.test(x)));
  expect(loose).toEqual([]);
});
test.each(Object.entries(code))('%s asks for its buttons', (_f, s) => expect(s.match(/<button|createElement\('button'\)/g)).toBeNull());
test('every piece has its line in the guideline', () => { for (const k of ['bk-card', 'bk-tile', 'bk-slip', '`strip`', '`front`', '`parts`', '`folders`', '`ways`', '`act`', '`flag`', '`head`', '`tell`']) expect(guide).toContain(k); });
test.each(Object.entries({ ...code, 'src/ui/panel.ts': read('src/ui/panel.ts') }))('%s has the picture at the head of its pages, and no title of its own', (_f, s) => { expect(s).toMatch(/\bfront\(/); expect(s.match(/<h[12]\b|class="(?:head|title)\b/g)).toBeNull(); });
