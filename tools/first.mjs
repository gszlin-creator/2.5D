/* Puts the loading page (src/ui/book/loading/) at the top of the page, and everything heavy at its foot, so that there is something to look at while the rest is still on its way. For vite.config.ts. */
import { readFileSync } from 'node:fs';
const AT = new URL('../src/ui/book/loading/', import.meta.url), read = (/** @type {string} */ f) => readFileSync(new URL(f, AT), 'utf8').replace(/url\('([^']+\.woff2)'\)/g, (_, u) => `url(data:font/woff2;base64,${readFileSync(new URL(u, new URL(f, AT))).toString('base64')})`);
const page = () => `<style>${read('page.css').replace(/\/\*[\s\S]*?\*\/|\n\s*/g, ' ')}${read('road.css').replace(/\/\*[\s\S]*?\*\//g, '')}</style>\n${read('page.html')}`;
const put = (/** @type {string} */ html) => html.replace('<body>', () => `<body>\n${page()}`);
/** @returns {import('vite').Plugin[]} */
export const first = () => [
  { name: 'loading-page', apply: 'serve', transformIndexHtml: { order: 'pre', handler: put } },
  { name: 'loading-page-built', apply: 'build', enforce: 'post', generateBundle: { order: 'post', handler(_, all) {
    for (const f of Object.values(all)) if (f.type === 'asset' && f.fileName.endsWith('.html')) {
      let html = String(f.source), foot = ''; const take = (/** @type {string} */ from, /** @type {string} */ to) => { const a = html.indexOf(from), b = a < 0 ? -1 : html.indexOf(to, a); if (b < 0) throw new Error(`No ${from} in ${f.fileName}`); foot = html.slice(a, b + to.length) + '\n' + foot; html = html.slice(0, a) + html.slice(b + to.length); };
      take('<script type="module" crossorigin>', '</script>'); take('<style rel="stylesheet" crossorigin>', '</style>');
      const end = html.lastIndexOf('</body>'); f.source = put(html.slice(0, end) + foot + html.slice(end));
    }
  } } },
];
