import { FOES, type FoeId, GRIPS, JOBS, JOBS_LEVEL, PERKS, REGIONS, type RegionId, SKILLS, SKILL_IDS, placeName, regionAt } from './data';
import { type State, clearedOf, crafted, findsOf, hasKept, isBroken, metFind, spotOpen, unlocked } from './engine';
import { ITEMS, type ItemId, SPOTS4, USES } from './hoard';
import { TAKEN_APART, keepsakeOf } from './keepsakes';
import { FILES, FROMS, LIMBS, LINE, PAGES, TIES, entryName, folderName, open, shown, standing, treeOf } from './library';
import { shelfOf } from './shelf';
import { ALTERS, ALTER_IDS, type AlterId, FINDS, FIND_IDS, type FindId, KEEPS, type KeepId, SETS, SPOTS, SPOT_IDS, type SpotId, SUPPERS, SUPPER_IDS, type SupperId } from './work';

/* One search for everything he knows of: what it could find, and what it does find. What he has not met yet is never given away. No DOM here. */
export type Kind = 'skills' | 'things' | 'foes' | 'places';
export const KINDS: Record<Kind, string> = { skills: 'Skills', things: 'Things', foes: 'Foes', places: 'Places' };
/** Where the page of a thing is. */
export type To =
  | { at: 'skill'; id: string } | { at: 'passive'; limb: string } | { at: 'thing'; id: ItemId } | { at: 'find'; id: FindId } | { at: 'keep'; id: KeepId; spot: SpotId } | { at: 'keepsake'; id: ItemId }
  | { at: 'supper'; id: SupperId } | { at: 'upgrade'; id: AlterId } | { at: 'foe'; id: FoeId } | { at: 'road'; id: RegionId | 'on' } | { at: 'city' } | { at: 'spot'; id: SpotId };
export interface Entry { kind: Kind; name: string; /** What it does, or is. */ text: string; /** Where it is filed, and how he stands with it. */ note: string; his: boolean; to: To; /** Other words that should find it. */ also: string }
const low = (name: string) => name.replace('The ', 'the ');

/** Everything that can be found, in the order of the menus. */
export function everything(s: State): Entry[] {
  const out: Entry[] = [], add = (kind: Kind, name: string, text: string, note: string, his: boolean, to: To, ...also: string[]) => out.push({ kind, name, text, note, his, to, also: also.join(' ') }), shelf = shelfOf(s), works = s.level >= JOBS_LEVEL;
  for (const p of PAGES.filter((x) => shown(shelf, x))) { const his = shelf.known.includes(p.id); add('skills', p.name, p.text, `${FILES[p.file].name}. ${shelf.slots.includes(p.id) ? 'In use' : his ? 'He has it' : 'Not his yet'}`, his, { at: 'skill', id: p.id }, p.where, FROMS[p.from], ...[...p.gives, ...p.takes].map((t) => TIES[t].name)); }
  for (const limb of Object.keys(LIMBS)) if (open(shelf, treeOf(limb))) LINE[limb].forEach((e, i) => { if (!('rung' in e)) return; const g = LIMBS[limb].rungs[e.rung], his = standing(shelf, limb, i) === 'his'; add('skills', entryName(limb, e), g.text, `Passive in ${FILES[treeOf(limb)].name}, ${folderName(limb)}. ${his ? 'Always on' : 'Not his yet'}`, his, { at: 'passive', limb }); });
  for (const id of s.things) { const k = ITEMS[id], sort = k.grip ? GRIPS[k.grip] : k.place === 'wear' ? 'Clothing' : 'Oddity'; add('things', k.name, `${k.gives}. ${k.says}`, `${sort}. ${isBroken(s, id) ? 'Broken' : SPOTS4.some((p) => s.kit[p] === id) ? 'On him' : 'In the sack'}`, true, { at: 'thing', id }, k.grip ? 'weapon' : USES[k.use], k.rest ? 'skill' : 'effect', k.foe ? FOES[k.foe].name : ''); }
  for (const w of TAKEN_APART) { const k = keepsakeOf(s, w); if (k) add('things', k.name, k.owner, `Keepsake, from the ${ITEMS[w].name}`, true, { at: 'keepsake', id: w }, JOBS.tinker.name); }
  if (works) {
    for (const id of FIND_IDS) if (metFind(s, id)) add('things', FINDS[id].name, FINDS[id].quip, `Rare find. ${findsOf(s, id)} in the sack`, true, { at: 'find', id }, SPOTS[FINDS[id].from].name);
    for (const spot of SPOT_IDS) SETS[spot]?.forEach((id, i) => { if (hasKept(s, spot, i)) add('things', KEEPS[id].name, KEEPS[id].quip, `Collection, from ${SPOTS[spot].name}`, true, { at: 'keep', id, spot }); });
    for (const id of SUPPER_IDS) add('things', SUPPERS[id].name, SUPPERS[id].text, s.suppers?.some((x) => x.id === id) ? 'Supper. Eaten' : 'Supper', !!s.cooked?.[id], { at: 'supper', id }, JOBS.cook.name, ...SUPPERS[id].needs.map((f) => FINDS[f].name));
    for (const id of ALTER_IDS) add('things', ALTERS[id].name, ALTERS[id].text, `Upgrade, ${GRIPS[ALTERS[id].grip]}. ${crafted(s, id) ? 'Made' : 'Not made yet'}`, crafted(s, id), { at: 'upgrade', id }, JOBS.tinker.name, FINDS[ALTERS[id].find].name);
  }
  for (const id of new Set(REGIONS.flatMap((r) => [...r.foes, r.boss]))) {
    if (!s.beaten?.[id]) continue; const homes = REGIONS.filter((r) => r.boss === id || r.foes.includes(id)), boss = homes[0].boss === id, k = SKILL_IDS.find((x) => SKILLS[x].from === id);
    add('foes', FOES[id].name, k ? (unlocked(s, k) ? `Taught him ${SKILLS[k].name}.` : `Still has ${SKILLS[k].name} to teach.`) : `Beaten ${s.beaten[id]} ${s.beaten[id] === 1 ? 'time' : 'times'}.`, `${boss ? 'Boss of' : 'Lives in'} ${homes.map((r) => r.name).join(' and ')}`, true, { at: 'foe', id }, boss ? 'boss' : '');
  }
  add('places', 'Gloomreach', 'People to talk to, and things to buy with gold.', 'City', true, { at: 'city' }, 'shop');
  const now = regionAt(s.mile), been = clearedOf(s); for (const r of [now, ...been.filter((x) => x !== now)]) add('places', r.name, PERKS[r.perk].text, been.includes(r) ? 'Cleared' : `He has got to ${placeName(s.mile)}`, true, { at: 'road', id: r === now ? 'on' : r.id }, 'road', ...r.foes.concat(r.boss).filter((f) => s.beaten?.[f]).map((f) => FOES[f].name));
  if (works) for (const id of SPOT_IDS) { const p = SPOTS[id], can = spotOpen(s, id); add('places', p.name, `${p.doing}. ${p.near}.`, can ? JOBS[p.job].name : `${JOBS[p.job].name}. Beat ${low(FOES[p.after!].name)} to open it`, can, { at: 'spot', id }, p.find && metFind(s, p.find) ? FINDS[p.find].name : ''); }
  return out;
}

const plain = (t: string) => t.toLowerCase().replace(/’/g, "'");
/** How well something fits what was typed: 4 its name starts with it, 3 a word of its name does, 2 it is somewhere in the name, 1 in the words about it, 0 not at all. */
function fits(words: string[], e: Entry) {
  const name = plain(e.name), all = `${name} ${plain(`${e.text} ${e.note} ${e.also}`)}`, parts = name.split(/[^a-z0-9']+/);
  return name.startsWith(words.join(' ')) ? 4 : words.every((w) => parts.some((p) => p.startsWith(w))) ? 3 : words.every((w) => name.includes(w)) ? 2 : words.every((w) => all.includes(w)) ? 1 : 0;
}
/** What was found, by kind: the kind with the best answer first, and in it the best answers, his before the rest. */
export function seek(q: string, among: Entry[]): { kind: Kind; list: Entry[] }[] {
  const words = plain(q).split(/\s+/).filter(Boolean); if (!words.length) return [];
  const hits = among.map((e) => ({ e, k: fits(words, e) })).filter((x) => x.k).sort((a, b) => b.k - a.k || +b.e.his - +a.e.his);
  return (Object.keys(KINDS) as Kind[]).map((kind) => ({ kind, best: hits.find((x) => x.e.kind === kind)?.k ?? 0, list: hits.filter((x) => x.e.kind === kind).map((x) => x.e) })).filter((g) => g.list.length).sort((a, b) => b.best - a.best);
}
