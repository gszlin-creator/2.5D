/* Which system each file belongs to, and which systems this branch alters.
     npm run touched             what this branch changes, and who else is changing the same files
     npm run touched -- --all    fails if a file of the game belongs to no system
   Who is handling each system right now is in project memory, in systems.md, under the same names. */
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const LIVE = 'origin/claude/project-thread-rsskya';
/** The first line that fits a file wins. */
export const SYSTEMS = [
  // Nearly every clash so far was in one of these. Keep changes here small, and get them live soon.
  ['Shared middle', /^src\/(main|render\/stage|sim\/engine|sim\/data|ui\/panel|ui\/kit)\.ts$/],
  ['Skills and cabinet', /^src\/(sim\/(library|shelf|cards)\.ts|ui\/cabinet\/)/],
  ['Gear, Sack and shops', /^src\/(sim\/(hoard|till)\.ts|ui\/(sack|compare)|stroll\/wares)/],
  ['Jobs', /^src\/(sim\/work\.ts|ui\/(trades|joined|trial)\.|render\/(sites|places|painted)\.ts)/],
  ['Gloomreach and errands', /^src\/(stroll\/|sim\/errands\.ts)/],
  ['Fight rules and balance', /^src\/(sim\/|carry\.ts)/],
  ['Sound', /^(src\/sound\/|public\/sound\/|src\/ui\/ears\.ts)/],
  ['Goblin and forms', /^src\/render\/(goblin|arms|wardrobe|charms|gifts|bak(e|ing)\.ts)|^src\/skins/],
  ['Creeps and bosses', /^src\/render\/(frames\/|beasts|giants|debts|sodden|congregation|garden|folk|form-bodies|limber|shovel)/],
  ['Effects and big moments', /^src\/(render\/(fx|acts|form-acts|payoff|spectacle|glints|dodge|loose)\.ts|ui\/numbers\.ts)/],
  ['Places, light and the lens', /^src\/render\//],
  ['Interface', /^(src\/ui\/|index\.html|stroll\.html|public\/mugs\.json)/],
  ['Building and releases', /^(\.github\/|src\/version|tools\/(release|systems)|CHANGELOG|CLAUDE|package|vite|tsconfig|\.gitignore)/],
  ['Tools, tests and notes', /^(tools|test)\/|^(README|GUIDELINE)/],
];
export const systemOf = (file) => SYSTEMS.find(([, fits]) => fits.test(file))?.[0];

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const list = (s) => s.split('\n').filter(Boolean);

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  if (process.argv.includes('--all')) {
    const lost = list(git('ls-files')).filter((f) => !systemOf(f));
    if (lost.length) { console.error(`In no system yet (add them in tools/systems.mjs):\n  ${lost.join('\n  ')}`); process.exit(1); }
    console.log('Every file belongs to a system.');
  } else {
    git('fetch', '-q', 'origin', '+refs/heads/*:refs/remotes/origin/*');
    const mine = new Set([...list(git('diff', '--name-only', git('merge-base', 'HEAD', LIVE))), ...list(git('ls-files', '--others', '--exclude-standard'))]);
    const by = Map.groupBy([...mine], (f) => systemOf(f) ?? 'In no system yet');
    console.log(mine.size ? 'This branch alters:' : 'This branch alters nothing.');
    for (const [name, files] of by) console.log(`  ${name}: ${files.join(', ')}`);
    const behind = +git('rev-list', '--count', `HEAD..${LIVE}`);
    if (behind) console.log(`\nLive has ${behind} commits this branch lacks. Merge live in before going on.`);
    const here = git('rev-parse', '--abbrev-ref', 'HEAD');
    for (const b of list(git('branch', '-r', '--no-merged', LIVE, '--format=%(refname:short)'))) {
      if (b === `origin/${here}`) continue;
      const both = list(git('diff', '--name-only', `${LIVE}...${b}`)).filter((f) => mine.has(f));
      if (both.length) console.log(`\n${b} (last changed ${git('log', '-1', '--format=%ar', b)}) is not live and changes the same files: ${both.join(', ')}`);
    }
  }
}
