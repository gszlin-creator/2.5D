// With `npm run dev` running: node tools/loading.mjs. Paints the pictures of the loading page again (tools/loading-art.ts) and keeps them in src/ui/book/loading/. Needs Playwright.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
const { chromium } = createRequire('/')('playwright'), PORT = process.env.PORT || 5173, TO = new URL('../src/ui/book/loading/', import.meta.url);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log(e.message));
await p.goto(`http://localhost:${PORT}/tools/loading.html`, { waitUntil: 'commit' }); await p.waitForFunction(() => document.title === 'done', null, { timeout: 60000 });
if (process.argv[2]) await p.screenshot({ path: process.argv[2], fullPage: true });
/** A picture of few colours takes a third of the room if it lists them first. */
const pack = async (url) => {
  const { w, h, d } = await p.evaluate(async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return { w: c.width, h: c.height, d: [...new Uint32Array(g.getImageData(0, 0, c.width, c.height).data.buffer)] }; }, url);
  const many = new Map(); for (const c of d) many.set(c, (many.get(c) ?? 0) + 1); const at = new Map(), list = [...many].sort((a, c) => c[1] - a[1]).map(([c]) => c), rgb = (c) => [c & 255, (c >> 8) & 255, (c >> 16) & 255, c >>> 24];
  // past 256 colours the rarest become their nearest neighbour
  const kept = list.slice(0, 256); kept.forEach((c, i) => at.set(c, i)); for (const c of list.slice(256)) { const q = rgb(c); let best = 1e9; kept.forEach((k, i) => { const r = rgb(k), o = r.reduce((s, v, j) => s + (v - q[j]) ** 2 * (j === 3 ? 9 : 1), 0); if (o < best) { best = o; at.set(c, i); } }); }
  const rows = Buffer.alloc((w + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) rows[y * (w + 1) + 1 + x] = at.get(d[y * w + x]);
  const part = (name, body) => { const o = Buffer.alloc(12 + body.length); o.writeUInt32BE(body.length); o.write(name, 4); body.copy(o, 8); o.writeUInt32BE(crc32(o.subarray(4, 8 + body.length)), 8 + body.length); return o; }, head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 3, 0, 0, 0], 8);
  const all = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('PLTE', Buffer.from(kept.flatMap((c) => rgb(c).slice(0, 3)))), part('tRNS', Buffer.from(kept.map((c) => c >>> 24))), part('IDAT', deflateSync(rows, { level: 9 })), part('IEND', Buffer.alloc(0))]);
  return `url(data:image/png;base64,${all.toString('base64')})`;
};
const made = await p.evaluate(() => window.made), file = async (name, who, sets, more = []) => { const out = [...more]; for (const s of sets) for (const [k, u] of Object.entries(s)) out.push(`--on-${k}: ${await pack(u)};`); const text = `/* Painted by tools/loading.mjs. Do not change by hand. */\n${who} {\n  ${out.join('\n  ')}\n}\n`; writeFileSync(new URL(name, TO), text); console.log(name, `${(text.length / 1024).toFixed(1)} KB`); };
await file('road.css', '#loading', [made.both, made.road], [`--wide: ${made.size[0]}; --tall: ${made.size[1]};`]); await file('city.css', '#loading.city', [made.city]); console.log('he is', made.size.join(' x '), 'dots'); await b.close();
