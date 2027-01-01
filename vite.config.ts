import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { current } from './tools/release.mjs';
import { first } from './tools/first.mjs';
import { skins } from './tools/skins.mjs';

// One self-contained index.html: the same file can be hosted, or wrapped in an iOS web view. The music and the skins lie beside it.
export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(current().number) },
  plugins: [skins(), viteSingleFile(), first()],
  build: { target: 'es2022', assetsInlineLimit: 1e8 },
});
