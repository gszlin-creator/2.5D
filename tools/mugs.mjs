// With `npm run dev` running: node tools/mugs.mjs. Draws every foe's portrait from its model and writes public/mugs.json. Run it after adding or changing a foe. Needs Playwright.
import { createRequire } from 'module'; import { writeFileSync } from 'fs';
const { chromium } = createRequire('/')('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 500, height: 300 } });
p.on('pageerror', (e) => console.log(e.message)); p.on('console', (m) => console.log(m.text()));
await p.goto('http://localhost:5173/tools/mugs.html', { waitUntil: 'commit' }); await p.waitForFunction(() => document.title === 'done', null, { timeout: 300000 });
const out = await p.evaluate(() => window.out); await b.close();
writeFileSync(new URL('../public/mugs.json', import.meta.url), JSON.stringify(out, null, 1)); console.log(Object.keys(out).length, 'portraits,', JSON.stringify(out).length, 'bytes');
