import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { first } from './tools/first.mjs';
import { skins } from './tools/skins.mjs';

/** The walk through Gloomreach on its own page, for trying out: `npx vite build -c vite.stroll.config.ts`. */
export default defineConfig({ base: './', plugins: [skins(), viteSingleFile(), first()], build: { target: 'es2022', assetsInlineLimit: 1e8, outDir: 'dist-stroll', rollupOptions: { input: 'stroll.html' } } });
