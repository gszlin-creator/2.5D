import { SKILLS, type SkillId } from './data';
import { type State, unlocked, wear } from './engine';
import { SPOTS4 } from './hoard';
import { FIRST_KEPT, type FileId, PAGE, PAGES, type Shelf, pageOf, rumoursFor, settle, works as suits } from './library';
import { openTo } from './depth';

/* The filing cabinet, looking straight at his save. Nothing is kept twice: what the cabinet changes here is changed in the save itself. */
export function shelfOf(s: State): Shelf {
  s.cards ??= []; s.steps ??= [1, 1, 1, 1]; s.forms ??= []; s.freshSkills ??= [];
  const f = s.party[0];
  return {
    get known() { return PAGES.filter((p) => unlocked(s, p.skill)).map((p) => p.id); }, set known(_) { /* follows from his level, his cards and the foes he has beaten */ },
    get fresh() { return s.freshSkills!; }, set fresh(v) { s.freshSkills = v; },
    get slots() { return f.slots.map((x) => (x && pageOf(x.skill)?.id) ?? null); },
    set slots(v) { const was = f.slots; f.slots = v.map((id) => { const k = id ? PAGE[id]?.skill : null; return k ? was.find((x) => x?.skill === k) ?? { skill: k, rule: SKILLS[k].rules[0] } : null; }); if (f.queued && !f.slots.some((x) => x?.skill === f.queued)) f.queued = null; },
    get uses() { return Object.fromEntries(PAGES.map((p) => [p.id, s.used?.[p.skill] ?? 0])); }, set uses(_) { /* only fights add to these */ },
    get unlocked() { return s.cards!; }, set unlocked(v) { s.cards = v; },
    get points() { return s.level - 1 + (s.gifts ?? 0); }, set points(_) { /* one a level */ },
    get met() { return s.used?.kindle && s.used.gale ? ['arson' as const] : []; }, set met(_) { /* opened by what he has done */ },
    get wanted() { return s.wanted ?? null; }, set wanted(v) { s.wanted = v; },
    get kept() { return (s.kept ?? FIRST_KEPT) as FileId[]; }, set kept(v) { s.kept = v; },
    get rumours() { return rumoursFor(this.known, openTo(s).map((r) => r.id)); }, set rumours(_) { /* follows from where he can go */ },
    get pinned() { return s.pinned && this.rumours.includes(s.pinned) ? s.pinned : null; }, set pinned(v) { s.pinned = v; },
    get places() { return s.steps!; }, set places(v) { s.steps = v; },
    get notes() { return s.notes ?? 0; }, set notes(v) { s.notes = v; },
    get forms() { return s.forms!; }, set forms(_) { /* won, never bought */ },
    get kit() { return s.kit; }, set kit(v) { for (const p of SPOTS4) wear(s, p, v[p]); },
    get things() { return s.things; }, set things(_) { /* found, never given back */ },
    get broken() { return s.broken ?? []; }, set broken(_) { /* the bench's business */ },
    get form() { return s.form ?? null; }, set form(v) { if (v === (s.form ?? null)) return; s.form = v; if (v && !s.tried?.includes(v)) s.tried = [...(s.tried ?? []), v]; if (!f.turned) f.fury = 0; },
    get auto() { return s.auto ?? 'tap'; }, set auto(v) { s.auto = v; },
  };
}
/** Spends his points on the way to what he wants, and says which skills that brought. */
export const chase = (s: State): SkillId[] => settle(shelfOf(s)).map((id) => PAGE[id].skill);
/** Whether a skill works with what is in his hand. */
export const heldFor = (s: State, id: SkillId) => { const p = pageOf(id); return !p || suits(p.id, s.kit.hand); };
