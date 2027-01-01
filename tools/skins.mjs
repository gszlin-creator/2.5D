import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { runnerImport } from 'vite';

const HERE = decodeURI(new URL('..', import.meta.url).pathname), NAME = 'virtual:skins', ID = '\0' + NAME, KEEP = HERE + 'node_modules/.cache/skins/';
/** Changes whenever anything a skin is made from does. */
const sources = () => { const h = createHash('sha1'); for (const d of ['src/render', 'src/stroll', 'src/sim']) for (const f of readdirSync(HERE + d, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).sort()) h.update(f).update(readFileSync(`${HERE}${d}/${f}`)); return h.digest('hex').slice(0, 16); };
/** Works out every skin in the game: the Merchant's as text, the rest squeezed for files. Takes half a minute, so it is kept until something changes. */
async function work() {
  const kept = `${KEEP}${sources()}.json`; if (existsSync(kept)) return JSON.parse(readFileSync(kept, 'utf8'));
  const { module } = await runnerImport(HERE + 'src/render/baking.ts', { configFile: false, root: HERE, logLevel: 'error', plugins: [skins(false)] });
  const all = { baked: module.bake(), rest: Object.fromEntries([...module.larder()].map(([n, b]) => [n, gzipSync(b, { level: 9 }).toString('base64')])) };
  rmSync(KEEP, { recursive: true, force: true }); mkdirSync(KEEP, { recursive: true }); writeFileSync(kept, JSON.stringify(all)); return all;
}
/** Hands the game its skins ready made. Only a real build does the work; anything else gets none and models them live. */
/** @returns {import('vite').Plugin} */
export function skins(live = true) {
  let build = false;
  return {
    name: 'skins', configResolved(c) { build = c.command === 'build'; },
    resolveId(id) { return id === NAME ? ID : undefined; },
    async load(id) {
      if (id !== ID) return; if (!live || !build) return 'export default {};export const files = {}';
      const { baked, rest } = await work(), files = {};
      // the name changes with what is inside, so a phone never pairs an old file with a new game
      for (const [n, b] of Object.entries(rest)) { const source = Buffer.from(b, 'base64'); files[n] = `skins/${n}-${createHash('sha1').update(source).digest('hex').slice(0, 8)}.bin`; this.emitFile({ type: 'asset', fileName: files[n], source }); }
      return `export default ${JSON.stringify(baked)};export const files = ${JSON.stringify(files)}`;
    },
  };
}
