import { defineConfig, type Plugin, runnerImport } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const HERE = decodeURI(new URL('.', import.meta.url).pathname), NAME = 'virtual:skins', ID = '\0' + NAME;
/** Hands the game its slowest skins ready made. Only a real build does the work; anything else gets none and models them live. */
export function skins(live = true): Plugin {
  let build = false;
  return {
    name: 'skins', configResolved(c) { build = c.command === 'build'; },
    resolveId(id) { return id === NAME ? ID : undefined; },
    async load(id) {
      if (id !== ID) return; if (!live || !build) return 'export default {}';
      const inside = { configFile: false as const, root: HERE, logLevel: 'error' as const, plugins: [skins(false)] };
      const { module } = await runnerImport<typeof import('./src/render/baking')>(HERE + 'src/render/baking.ts', inside);
      return `export default ${JSON.stringify(module.bake())}`;
    },
  };
}

// `vite build --mode cabinet` makes the trial copy of the filing cabinet alone.
// One self-contained index.html: the same file can be hosted, or wrapped in an iOS web view.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [skins(), viteSingleFile()],
  build: { target: 'es2022', assetsInlineLimit: 1e8, ...(mode === 'cabinet' && { outDir: 'dist-cabinet', copyPublicDir: false, rollupOptions: { input: 'cabinet.html' } }) },
}));
