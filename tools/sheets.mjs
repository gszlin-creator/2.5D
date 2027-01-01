/* Reads files as they are on disk, for test/standard.test.ts: the test runner hands style sheets over empty. */
import { globSync, readFileSync } from 'node:fs';
export const read = (/** @type {string} */ f) => readFileSync(f, 'utf8');
export const sheets = () => globSync(['src/ui/**/*.css', 'src/stroll/*.css']).map((f) => f.replaceAll('\\', '/'));
