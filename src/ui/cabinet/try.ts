import '../style.css';
import '../look/look.css';
import '../look/fable.css';
import './cabinet.css';
import { ready } from '../kit';
import { hash } from '../look/dots';
import { type State, newGame } from '../../sim/engine';
import { type FileId, PAGE, PAGES, THINGS, type Shelf, TREES, TREE_IDS, open, settle, spare, takeRung, treeOf, under } from '../../sim/library';
import { WEAPON_IDS } from '../../sim/data';
import { Cabinet, type Kit } from './cabinet';

/* A copy for trying the cabinet and the trees at full size, away from the fight. It keeps its own save and touches no other. */
const KEY = 'underdeep.cabinet.v3', PACE = [14, 45, 120], order = [...PAGES].sort((a, b) => +(b.from === 'always') - +(a.from === 'always') || hash(a.name.length * 31 + a.id.charCodeAt(1), a.id.charCodeAt(2), 5) - hash(b.name.length * 31 + b.id.charCodeAt(1), b.id.charCodeAt(2), 5));
interface Kept { shelf: Shelf; sets: Kit[]; size: number }
const LEVEL: Record<number, Partial<State>> = { 14: { level: 7, mile: 5, gear: { blade: 2, sack: 2, coat: 2, lantern: 2 } }, 45: { level: 20, mile: 20, gear: { blade: 10, sack: 10, coat: 10, lantern: 10 } }, 120: { level: 41, mile: 45, gear: { blade: 19, sack: 19, coat: 19, lantern: 19 } } };
/** He has had `size` of them: as many levels in each file as that takes, and the ones a tree would have given have been given. */
function start(size: number): Kept {
  const grown: Shelf['grown'] = size < 20 ? { armed: 5, alchemy: 3, unarmed: 2 } : size < 60 ? { alchemy: 12, armed: 9, unarmed: 6, tinker: 6, mend: 4, trick: 3, hob: 4 } : Object.fromEntries(TREE_IDS.map((t) => [t, 60])), shelf: Shelf = { known: PAGES.filter((p) => p.from === 'always').map((p) => p.id), fresh: [], slots: ['lit-bottle', 'headbutt', 'jaw-trap', 'pot-lid'], uses: {}, taken: {}, grown, active: size < 20 ? ['alchemy', 'unarmed'] : ['alchemy', 'armed'], wanted: null, places: size < 20 ? [2, 1, 1, 1] : size < 60 ? [4, 3, 3, 2] : [9, 7, 6, 4], notes: size < 20 ? 40 : 260, rare: size < 20 ? [] : ['The Sexton’s Ledger'], hand: 'cleaver', owned: size < 20 ? ['cleaver', 'knuckles'] : size < 60 ? ['cleaver', 'sock', 'spade', 'hook', 'jotunn', 'knuckles'] : [...WEAPON_IDS, 'jotunn', 'knuckles'], worn: size < 20 ? ['plain-coat-1', null, null] : ['coat-1', 'orb', 'odd-1'], things: size < 20 ? ['plain-coat-1', 'odd-1'] : size < 60 ? ['coat-1', 'plain-coat-1', 'orb', 'odd-1', 'odd-2', 'odd-6'] : Object.keys(THINGS), form: null };
  const keepBack = size >= PAGES.length ? 0 : 2; for (const t of Object.keys(grown) as FileId[]) for (let go = true; go;) { go = false; for (const l of under(TREES[t])) if (spare(shelf, t) > keepBack && takeRung(shelf, l.id)) go = true; } settle(shelf);
  for (const p of order) if (shelf.known.length < size && p.from !== 'tree' && open(shelf, p.file as FileId) && !shelf.known.includes(p.id)) shelf.known.push(p.id);
  if (size >= PAGES.length) for (const t of TREE_IDS) shelf.grown[t] = under(TREES[t]).reduce((n, l) => n + l.rungs.length, 0);
  shelf.fresh = shelf.known.slice(-3); shelf.known.forEach((k, i) => { shelf.uses[k] = Math.round((size * 60) / (1 + (hash(i, 3) * 30))); }); for (const k of shelf.slots) shelf.uses[k!] = size * 40;
  const none = (name: string, boss?: Kit['boss']): Kit => ({ name, four: null, hand: 'cleaver', worn: shelf.worn, form: shelf.form, boss });
  return { shelf, size, sets: [{ name: 'For the road', four: [...shelf.slots], hand: 'cleaver', worn: shelf.worn, form: shelf.form }, { name: 'Something odd', four: [shelf.known.includes('pocket-sand') ? 'pocket-sand' : 'rusty-nail', 'tantrum', 'patched-bellows', 'lit-bottle'], hand: size < 20 ? 'knuckles' : 'jotunn', worn: shelf.worn, form: null }, none('Free'), { ...none('', 'watchman'), four: ['lit-bottle', 'patched-bellows', 'pot-lid', 'quick-stitches'] }, none('', 'ferryman'), none('', 'toad'), none('', 'moth')] };
}
let kept: Kept; try { kept = JSON.parse(localStorage.getItem(KEY)!) ?? start(45); } catch { kept = start(45); }
{ // a copy kept before gear came into it: what is his stays his, and weapon skills move to the second row
  const n = start(kept.size), s = kept.shelf, gone = (k: string | null) => !k || !PAGE[k] || PAGE[k].file === 'gear', fill = (four: (string | null)[]) => four.map((k) => (gone(k) ? n.shelf.slots.find((x) => !four.includes(x)) ?? null : k));
  for (const k of [s, ...kept.sets]) if ((k.hand as string) === 'bare') k.hand = 'knuckles';
  s.known = [...new Set([...n.shelf.known.filter((k) => PAGE[k].from === 'always'), ...s.known.filter((k) => !gone(k))])]; s.fresh = s.fresh.filter((k) => !gone(k)); s.slots = fill(s.slots); if (gone(s.wanted)) s.wanted = null; for (const k of kept.sets) if (k.four) k.four = fill(k.four); // skills get names, so some blanks go
  for (const k of s.known) { const f = PAGE[k].file; if (f !== 'gear' && !open(s, f)) s.grown[f] = 0; }
  if (s.form === undefined) { s.form = null; if (kept.size >= 45) { s.grown.hob = Math.max(4, s.grown.hob ?? 0); s.taken.hob ||= 1; s.form = 'puffed'; } for (const k of kept.sets) k.form = s.form; } // the passive tree and its forms were folded in
  if (!s.worn) { s.hand ??= 'cleaver'; s.owned = n.shelf.owned; s.worn = n.shelf.worn; s.things = n.shelf.things; for (const k of kept.sets) { k.hand ??= 'cleaver'; k.worn = s.worn; } }
}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* private mode */ } };
await ready;
const root = document.getElementById('cab')!, q = new URLSearchParams(location.search); if (q.has('strip')) document.documentElement.style.setProperty('--sar', '84px');
const cab = new Cabinet(root, {
  get: () => kept.shelf, body: () => Object.assign(newGame(7), LEVEL[kept.size]), keep, get sets() { return kept.sets; },
  pretend(p) { const s = kept.shelf; if (p.do === 'meet') s.grown[p.tree] ??= 0; else { const t = treeOf(p.limb); s.grown[t] = (s.grown[t] ?? 0) + 1; } },
  foot() {
    const e = document.createElement('div'); e.className = 'trial'; e.innerHTML = '<p>Trial copy. Your real game is untouched. Start again with:</p><div></div>';
    for (const n of PACE) { const b = document.createElement('button'); b.textContent = `${n} skills`; b.setAttribute('aria-pressed', String(kept.size === n)); b.onclick = () => { kept = start(n); keep(); cab.draw(); cab.say(`He knows ${n} skills.`); }; e.lastElementChild!.append(b); }
    const left = PAGES.filter((p) => p.from !== 'tree' && open(kept.shelf, p.file as FileId) && !kept.shelf.known.includes(p.id)); if (left.length) { const b = document.createElement('button'); b.className = 'more'; b.textContent = 'Pretend a foe or a person taught him something'; b.onclick = () => cab.taught(left[Math.floor(Math.random() * left.length)].id); e.append(b); }
    if (!open(kept.shelf, 'arson')) { const b = document.createElement('button'); b.className = 'more'; b.textContent = 'Pretend he used a fire bottle and the bellows'; b.onclick = () => { kept.shelf.grown.arson = 3; keep(); cab.draw(); cab.say('A new file, and a smell of smoke: Arsonist.'); }; e.append(b); }
    if (!open(kept.shelf, 'gem')) { const b = document.createElement('button'); b.className = 'more'; b.textContent = 'Pretend he collected fifty kinds of rock'; b.onclick = () => { kept.shelf.grown.gem = 2; keep(); cab.draw(); cab.say('A file nobody had mentioned: Gem Wizard.'); }; e.append(b); } return e;
  },
});
const arrange = () => { const side = parseFloat(getComputedStyle(document.getElementById('safe')!).right) || 0; if (side >= 40 && innerHeight > innerWidth) root.dataset.strip = '1'; else delete root.dataset.strip; };
new ResizeObserver(() => { arrange(); cab.draw(); }).observe(document.getElementById('safe')!);
if (q.get('n')) kept = start(+q.get('n')!);
arrange(); cab.draw(); Object.assign(window, { cab, kept: () => kept });
