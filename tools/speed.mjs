/* What a built copy of the game costs to run. Build first, then:
     node tools/speed.mjs                 every scene, from dist/
     node tools/speed.mjs fight menu      only these
     node tools/speed.mjs --dir other fight      another build, to compare
   Nothing is drawn: the calls to the graphics chip are counted and dropped, so what is timed is the game's own work, and the numbers
   are the same on any machine but for the milliseconds. Those are on a processor slowed four times, about a phone a few years old.
   first: from opening the page to its first picture. ms and slow: what an ordinary and a slow frame take. freeze: the longest it stood still.
   What is allowed is in GUIDELINE.md, under Speed. Needs Playwright. */
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { gzipSync } from 'node:zlib';

const { chromium } = createRequire('/')('playwright');
const args = process.argv.slice(2), at = args.indexOf('--dir'), dir = at < 0 ? 'dist' : args.splice(at, 2)[1], SECONDS = +(process.env.SECONDS || 6);
/** What is changed in a new game's save to stand in each place. */
const SCENES = {
  new: {}, fight: { mile: 13 }, boss: { mile: 15, bossReady: true }, dig: { mile: 13, job: 'dig' }, menu: { mile: 13 }, form: { mile: 61, forms: ['fomor'], form: 'fomor', auto: 'every' }, town: { mile: 13 },
};
const wanted = args.length ? args : Object.keys(SCENES);
const KINDS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg' };

/** Runs in the page before the game does. */
function watch() {
  const w = window.__speed = { frames: [], gaps: [], draws: 0, tris: 0, sent: 0, drawn: [], triangles: [], uploads: [], programs: 0, mem: new Map(), first: 0 };
  const P = WebGL2RenderingContext.prototype, bound = {}, over = (name, f) => { const was = P[name]; P[name] = function (...a) { return f.call(this, was, ...a); }; };
  const count = (mode, n, times = 1) => { w.draws++; if (mode === 4) w.tris += (n / 3) * times; };
  P.drawArrays = (m, _f, n) => count(m, n); P.drawElements = (m, n) => count(m, n); P.drawArraysInstanced = (m, _f, n, k) => count(m, n, k); P.drawElementsInstanced = (m, n, _t, _o, k) => count(m, n, k);
  for (const name of ['readPixels', 'clear', 'clearBufferfv', 'clearBufferiv', 'clearBufferuiv', 'clearBufferfi', 'blitFramebuffer', 'invalidateFramebuffer', 'generateMipmap']) P[name] = () => {};
  over('linkProgram', function (was, ...a) { w.programs++; return was.apply(this, a); });
  over('bindBuffer', function (was, t, b) { bound[t] = b; return was.call(this, t, b); });
  over('bufferData', function (was, t, d, ...a) { const n = typeof d === 'number' ? d : d?.byteLength ?? 0; w.sent += n; w.mem.set(bound[t], n); return was.call(this, t, d, ...a); });
  over('bufferSubData', function (was, t, o, d, from = 0, len = 0) { w.sent += len ? len * d.BYTES_PER_ELEMENT : d.byteLength; return was.call(this, t, o, d, from, len); });
  over('deleteBuffer', function (was, b) { w.mem.delete(b); return was.call(this, b); });
  let tex = null; over('bindTexture', function (was, t, x) { tex = x; return was.call(this, t, x); });
  const wide = (f) => ({ 0x881a: 8, 0x8814: 16, 0x8c3a: 4, 0x8229: 1, 0x822b: 2, 0x822d: 2, 0x822e: 4, 0x8231: 1 })[f] ?? 4;
  over('texStorage2D', function (was, t, l, f, x, y) { w.mem.set(tex, x * y * wide(f) * (l > 1 ? 4 / 3 : 1)); return was.call(this, t, l, f, x, y); });
  over('texStorage3D', function (was, t, l, f, x, y, z) { w.mem.set(tex, x * y * z * wide(f)); return was.call(this, t, l, f, x, y, z); });
  over('texImage2D', function (was, ...a) { if (a.length > 6 && !a[1]) w.mem.set(tex, a[3] * a[4] * wide(a[2])); return was.apply(this, a); });
  over('deleteTexture', function (was, x) { w.mem.delete(x); return was.call(this, x); });
  let buf = null; over('bindRenderbuffer', function (was, t, x) { buf = x; return was.call(this, t, x); });
  over('renderbufferStorageMultisample', function (was, t, s, f, x, y) { w.mem.set(buf, x * y * wide(f) * Math.max(1, s)); return was.call(this, t, s, f, x, y); });
  over('deleteRenderbuffer', function (was, x) { w.mem.delete(x); return was.call(this, x); });
  const next = window.requestAnimationFrame.bind(window); let last = 0;
  window.requestAnimationFrame = (f) => next((t) => {
    w.draws = w.tris = w.sent = 0; const a = performance.now(); f(t); const ms = performance.now() - a; if (!w.draws) return;
    w.first ||= a + ms; w.frames.push(ms); w.gaps.push(a - last); last = a; w.drawn.push(w.draws); w.triangles.push(w.tris); w.uploads.push(w.sent);
  });
}

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
const open = async (save) => {
  const page = await browser.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3 }); page.on('pageerror', (e) => console.log('ERROR', e.message));
  await page.route('**/*', (r) => { const u = new URL(r.request().url()), f = join(dir, u.pathname === '/' ? 'index.html' : u.pathname); return existsSync(f) ? r.fulfill({ body: readFileSync(f), contentType: KINDS[extname(f)] ?? 'application/octet-stream' }) : r.fulfill({ status: 404, body: '' }); });
  await page.addInitScript(watch); if (save) await page.addInitScript((s) => { if (!localStorage.length) localStorage.setItem('lanternroad.v2', JSON.stringify({ state: s, at: Date.now() })); }, save);
  const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable'); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto('http://game.test/'); await page.waitForFunction(() => window.__speed.frames.length > 2, null, { timeout: 90000 });
  return { page, cdp };
};
// a new game's own save is the one the others are made from
const fresh = await open(), base = await fresh.page.evaluate(() => { dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('lanternroad.v2')).state; }); await fresh.page.close();
const html = readFileSync(join(dir, 'index.html')); console.log(`page ${(html.length / 1e6).toFixed(2)} MB, ${(gzipSync(html).length / 1e6).toFixed(2)} MB sent`);

const rows = {}, profiles = {};
for (const scene of wanted) {
  const { page, cdp } = await open(scene === 'new' ? null : { ...base, level: 30, gold: 1e5, ...SCENES[scene], ...(scene === 'form' && { party: base.party.map((f) => ({ ...f, fury: 100 })) }), enemy: null, mode: 'walk' });
  if (scene === 'boss') { await page.waitForTimeout(500); await page.evaluate(() => document.getElementById('boss').click()); }
  if (scene === 'menu') await page.evaluate(() => document.querySelector('#tabs button').click());
  if (scene === 'town') { await page.evaluate(() => [...document.querySelectorAll('#tabs button')].at(-1).click()); await page.waitForTimeout(1000); await page.evaluate(() => { const w = window.__speed; document.querySelector('#sheet .city button').click(); w.left = performance.now(); }); await page.waitForFunction(() => document.getElementById('loading').className === 'city', null, { timeout: 10000, polling: 50 }); await page.waitForFunction(() => document.getElementById('loading').classList.contains('off') || document.getElementById('loading').hidden, null, { timeout: 60000, polling: 50 }); await page.evaluate(() => { window.__speed.frames = []; }); console.log(`into the city in ${await page.evaluate(() => Math.round(performance.now() - window.__speed.left))} ms`); }
  await page.waitForTimeout(scene === 'new' ? 0 : 6000); const stuck = await page.evaluate(() => Math.max(...window.__speed.frames.slice(2)));
  const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  await page.evaluate(() => { const w = window.__speed; w.frames = []; w.gaps = []; w.drawn = []; w.triangles = []; w.uploads = []; });
  if (process.env.WHERE) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.start'); }
  const a = await metrics(); await page.waitForTimeout(SECONDS * 1000); const z = await metrics();
  if (process.env.WHERE) { const { profile } = await cdp.send('Profiler.stop'), by = {}, nodes = new Map(profile.nodes.map((n) => [n.id, n.callFrame])); profile.samples.forEach((id, i) => { const n = nodes.get(id), k = `${n.functionName || '?'}:${n.lineNumber}:${n.columnNumber}`; by[k] = (by[k] ?? 0) + profile.timeDeltas[i] / 1000; }); profiles[scene] = Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 25); }
  const r = await page.evaluate(() => {
    gc(); const w = window.__speed, pick = (l, k) => [...l].sort((x, y) => x - y)[Math.min(l.length - 1, Math.floor(l.length * k))];
    return { n: w.frames.length, first: Math.round(w.first), ms: +pick(w.frames, 0.5).toFixed(2), slow: +pick(w.frames, 0.95).toFixed(1), worst: +pick(w.frames, 1).toFixed(0), draws: pick(w.drawn, 0.5), 'thousand triangles': Math.round(pick(w.triangles, 0.5) / 1000), 'KB sent': Math.round(pick(w.uploads, 0.5) / 1000), programs: w.programs, 'chip MB': Math.round([...w.mem.values()].reduce((x, y) => x + y, 0) / 1e6), 'heap MB': Math.round(performance.memory.usedJSHeapSize / 1e6), nodes: document.querySelectorAll('*').length };
  });
  const per = (k, by = 1) => +(((z[k] - a[k]) * by) / r.n).toFixed(2);
  rows[scene] = { ...r, freeze: Math.round(Math.max(stuck, r.worst)), layouts: per('LayoutCount'), 'page ms': +(per('LayoutDuration', 1000) + per('RecalcStyleDuration', 1000)).toFixed(2), 'busy %': Math.round(((z.TaskDuration - a.TaskDuration) / SECONDS) * 100) }; await page.close();
}
await browser.close();
console.table(rows);
for (const [s, p] of Object.entries(profiles)) { console.log(s); for (const [k, v] of p) console.log(`  ${(v / rows[s].n).toFixed(3)} ms a frame  ${k}`); }
