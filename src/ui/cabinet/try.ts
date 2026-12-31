import '../style.css';
import '../look/look.css';
import '../look/fable.css';
import './cabinet.css';
import { ready } from '../kit';
import { hash } from '../look/dots';
import { type State, newGame } from '../../sim/engine';
import { type FileId, FILE_IDS, LIMBS, LINE, PAGES, THINGS, type Shelf, open, spare, unlock } from '../../sim/library';
import { WEAPON_IDS } from '../../sim/data';
import { Cabinet, type Kit } from './cabinet';

/* A copy for trying the cabinet at full size, away from the fight. It keeps its own save and touches no other. */
const KEY = 'underdeep.cabinet.v5', PACE = [14, 45, 120], order = [...PAGES].sort((a, b) => +(b.from === 'always') - +(a.from === 'always') || hash(a.name.length * 31 + a.id.charCodeAt(1), a.id.charCodeAt(2), 5) - hash(b.name.length * 31 + b.id.charCodeAt(1), b.id.charCodeAt(2), 5));
interface Kept { shelf: Shelf; sets: Kit[]; size: number }
const LEVEL: Record<number, Partial<State>> = { 14: { level: 7, mile: 5, gear: { blade: 2, sack: 2, coat: 2, lantern: 2 } }, 45: { level: 20, mile: 20, gear: { blade: 10, sack: 10, coat: 10, lantern: 10 } }, 120: { level: 41, mile: 45, gear: { blade: 19, sack: 19, coat: 19, lantern: 19 } } };
/** He has had `size` of them: the points his level brings, spent here and there, and the rest from foes, people and deeds. */
function start(size: number): Kept {
  const small = size < 20, all = size >= PAGES.length, met: FileId[] = small ? FILE_IDS.filter((f) => ['armed', 'alchemy', 'unarmed', 'tinker'].includes(f)) : all ? [...FILE_IDS] : FILE_IDS.filter((f) => f !== 'arson' && f !== 'gem' && f !== 'lamp'), lines = Object.values(LINE).reduce((n, l) => n + l.length, 0);
  const shelf: Shelf = { known: PAGES.filter((p) => p.from === 'always').map((p) => p.id), fresh: [], slots: ['lit-bottle', 'headbutt', 'jaw-trap', 'pot-lid'], uses: {}, unlocked: [], points: all ? lines : LEVEL[size].level! - 1, met, wanted: null, places: small ? [2, 1, 1, 1] : all ? [9, 7, 6, 4] : [4, 3, 3, 2], notes: small ? 40 : 260, rare: small ? [] : ['The Sexton’s Ledger'], hand: 'cleaver', owned: small ? ['cleaver', 'knuckles'] : all ? [...WEAPON_IDS, 'jotunn', 'knuckles'] : ['cleaver', 'sock', 'spade', 'hook', 'jotunn', 'knuckles'], worn: small ? ['plain-coat-1', null, null] : ['coat-1', 'orb', 'odd-1'], things: small ? ['plain-coat-1', 'odd-1'] : all ? Object.keys(THINGS) : ['coat-1', 'plain-coat-1', 'orb', 'odd-1', 'odd-2', 'odd-6'], form: null, auto: 'tap' };
  if (all) for (let go = true; go;) { go = false; for (const l of Object.keys(LIMBS)) if (unlock(shelf, l)) go = true; }
  else for (const l of small ? ['alchemy', 'armed', 'armed/one-handed'] : ['hob', 'armed', 'armed', 'armed', 'armed/one-handed', 'armed/one-handed/scrapping', 'armed/one-handed/scrapping', 'armed/one-handed/scrapping', 'unarmed', 'unarmed/battering-ram', 'unarmed/battering-ram', 'alchemy', 'alchemy/throwing-it', 'alchemy/throwing-it', 'alchemy/throwing-it', 'tinker']) if (LIMBS[l] && spare(shelf) > 0) unlock(shelf, l);
  for (const p of order) if (shelf.known.length < size && p.from !== 'tree' && open(shelf, p.file as FileId) && met.includes(p.file as FileId) && !shelf.known.includes(p.id)) shelf.known.push(p.id);
  shelf.fresh = shelf.known.slice(-3); shelf.known.forEach((k, i) => { shelf.uses[k] = Math.round((size * 60) / (1 + (hash(i, 3) * 30))); }); for (const k of shelf.slots) shelf.uses[k!] = size * 40;
  const none = (name: string, boss?: Kit['boss']): Kit => ({ name, four: null, hand: 'cleaver', worn: shelf.worn, form: shelf.form, boss });
  return { shelf, size, sets: [{ name: 'For the road', four: [...shelf.slots], hand: 'cleaver', worn: shelf.worn, form: shelf.form }, { name: 'Something odd', four: [shelf.known.includes('pocket-sand') ? 'pocket-sand' : 'rusty-nail', 'tantrum', 'patched-bellows', 'lit-bottle'], hand: size < 20 ? 'knuckles' : 'jotunn', worn: shelf.worn, form: null }, none('Free'), { ...none('', 'watchman'), four: ['lit-bottle', 'patched-bellows', 'pot-lid', 'quick-stitches'] }, none('', 'ferryman'), none('', 'toad'), none('', 'moth')] };
}
let kept: Kept; try { kept = JSON.parse(localStorage.getItem(KEY)!) ?? start(45); } catch { kept = start(45); }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* private mode */ } };
await ready;
const root = document.getElementById('cab')!, q = new URLSearchParams(location.search); if (q.has('strip')) document.documentElement.style.setProperty('--sar', '84px');
const cab = new Cabinet(root, {
  get: () => kept.shelf, body: () => Object.assign(newGame(7), LEVEL[kept.size]), keep, get sets() { return kept.sets; },
  pretend(p) { const s = kept.shelf; if (p.do === 'meet') s.met.push(p.file); else s.points++; },
  foot() {
    const e = document.createElement('div'); e.className = 'trial'; e.innerHTML = '<p>Trial copy. Your real game is untouched. Start again with:</p><div></div>';
    for (const n of PACE) { const b = document.createElement('button'); b.textContent = `${n} skills`; b.setAttribute('aria-pressed', String(kept.size === n)); b.onclick = () => { kept = start(n); keep(); cab.draw(); cab.say(`He knows ${n} skills.`); }; e.lastElementChild!.append(b); }
    { const b = document.createElement('button'); b.className = 'more'; b.textContent = 'Pretend he gained a level'; b.onclick = () => cab.level(); e.append(b); }
    const left = PAGES.filter((p) => p.from !== 'tree' && open(kept.shelf, p.file as FileId) && !kept.shelf.known.includes(p.id)); if (left.length) { const b = document.createElement('button'); b.className = 'more'; b.textContent = 'Pretend a foe or a person taught him something'; b.onclick = () => cab.taught(left[Math.floor(Math.random() * left.length)].id); e.append(b); }
    if (FILE_IDS.includes('arson') && !open(kept.shelf, 'arson')) { const b = document.createElement('button'); b.className = 'more'; b.textContent = 'Pretend he used a fire bottle and the bellows'; b.onclick = () => { kept.shelf.met.push('arson'); keep(); cab.draw(); cab.say('A new drawer, and a smell of smoke: Arsonist.'); }; e.append(b); }
    if (FILE_IDS.includes('gem') && !open(kept.shelf, 'gem')) { const b = document.createElement('button'); b.className = 'more'; b.textContent = 'Pretend he collected fifty kinds of rock'; b.onclick = () => { kept.shelf.met.push('gem'); keep(); cab.draw(); cab.say('A drawer nobody had mentioned: Gem Wizard.'); }; e.append(b); } return e;
  },
});
const arrange = () => { const side = parseFloat(getComputedStyle(document.getElementById('safe')!).right) || 0; if (side >= 40 && innerHeight > innerWidth) root.dataset.strip = '1'; else delete root.dataset.strip; };
new ResizeObserver(() => { arrange(); cab.draw(); }).observe(document.getElementById('safe')!);
if (q.get('n')) kept = start(+q.get('n')!);
arrange(); cab.draw(); Object.assign(window, { cab, kept: () => kept });
