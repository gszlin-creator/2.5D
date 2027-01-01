/* Reads the newest version out of CHANGELOG.md, the one place it is written down.
     node tools/release.mjs            its number
     node tools/release.mjs notes      its lines, for the release page
     node tools/release.mjs check REF  fails if the game differs from REF without a new number */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const HEAD = /^## (\d+(?:\.\d+)+) · (.+) · .+$/;
/** What a player gets. Anything else can change without a new version. */
const GAME = ['src', 'public', 'index.html'];

export function newest(text) {
  const lines = text.split('\n'), at = lines.findIndex((l) => l.startsWith('## ')), m = HEAD.exec(lines[at] ?? '');
  if (!m) throw new Error('The first heading in CHANGELOG.md should read: ## 0.15 · A short name · 2 Jan 2027');
  const end = lines.findIndex((l, i) => i > at && l.startsWith('## '));
  return { number: m[1], name: m[2], notes: lines.slice(at + 1, end < 0 ? undefined : end).join('\n').trim() };
}
export const current = () => newest(readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8'));
/** Whether version a comes after version b: 0.9 < 0.10 < 0.10.1. */
export function later(a, b) {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] ?? 0) - (y[i] ?? 0); if (d) return d > 0; }
  return false;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [what, ref] = process.argv.slice(2), now = current();
  if (what === 'notes') console.log(now.notes);
  else if (what === 'name') console.log(`${now.number} · ${now.name}`);
  else if (what === 'check') {
    const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const changed = git('diff', '--name-only', ref, '--', ...GAME).trim();
    let live = '0.0'; try { live = newest(git('show', `${ref}:CHANGELOG.md`)).number; } catch { /* live had no list yet */ }
    if (changed && !later(now.number, live)) { console.error(`The game changes, but CHANGELOG.md still starts at ${now.number} and live is at ${live}. Add the next version at the top.`); process.exit(1); }
    console.log(changed ? `Goes live as ${now.number}.` : 'Nothing a player would see has changed, so no new version is needed.');
  } else console.log(now.number);
}
