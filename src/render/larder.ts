import type * as THREE from 'three';
import { files } from 'virtual:skins';
import { open } from './bake';
import { type Clay, KEPT } from './clay';
import { Joint, type Model } from './rig';

/* Working a creep out of clay takes a phone one to seven seconds, and nothing else can move while it does. So a build works all of
   them out beforehand and lays each in a small file beside the page (baking.ts, tools/skins.mjs). A file is fetched when its creep is
   first drawn up, a few rooms before anyone meets it. Without the file, while developing or with no connection, the creep is worked
   out on the spot as it always was, so nothing ever depends on it. */

/** How long to hope for a file, in milliseconds, before working the thing out after all. */
const PATIENCE = 6000;
const shelf = new Map<string, { got?: Uint8Array; /** Opened: everything of this name wears the one skin. */ out?: ReturnType<typeof open>; lost?: boolean; since: number; done: Promise<void> }>();

/** Fetch these, if that has not been done. */
export function want(names: string[]) {
  for (const n of names) {
    const file = files[n]; if (!file || shelf.has(n)) continue;
    const it: NonNullable<ReturnType<typeof shelf.get>> = { since: performance.now(), done: Promise.resolve() }; shelf.set(n, it);
    it.done = (async () => {
      const r = await fetch(new URL(file, document.baseURI)); if (!r.ok || !r.body) throw new Error(`${r.status}`);
      it.got = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    })().catch(() => { it.lost = true; });
  }
}
/** Once these are here, or will not be coming. */
export const here = (names: string[]) => { want(names); return Promise.race([Promise.all(names.map((n) => shelf.get(n)?.done)), new Promise((f) => setTimeout(f, PATIENCE))]); };

/** What is in one of these files, if it has come, for things that are not models. It is not kept: the next time it is fetched again. */
export const bytes = (name: string) => { const b = shelf.get(name)?.got; if (b) shelf.delete(name); return b; };

/** For a body made all at once out of skins that have names (`Clay.build`): fetches them and puts them where it will look. False while there is something to wait for. */
export function laid(names: readonly string[]) {
  want([...names]);
  return names.map((n) => { const it = shelf.get(n); if (!it || KEPT.has(n)) return true; if (it.got) { KEPT.set(n, open(it.got).skin); it.got = undefined; return true; } return !!it.lost || performance.now() - it.since > PATIENCE; }).every(Boolean);
}

/** Every joint of a model, in an order that is the same each time it is drawn up. */
const jointsOf = (m: Model) => { const all: Joint[] = []; m.root.traverse((j) => { if (j instanceof Joint) all.push(j); }); return all; };
/** For a build: what goes in the file of a model drawn up by `stocked`, and what that is called. */
export function finished(m: Model): { name: string; skin: THREE.BufferGeometry; joints: number[] } | null {
  const clay = m.root.userData.clay as Clay | undefined, name = m.root.userData.stock as string | undefined; if (!clay || clay.empty || !name) return null;
  const all = jointsOf(m); clay.ahead(Infinity); return { name, skin: clay['made']!, joints: clay['joints'].map((j) => all.indexOf(j)) };
}

/** A whole list of them, each called by where it is listed. */
export const stockAll = <K extends string>(list: Partial<Record<K, () => Model>>) => Object.fromEntries(Object.entries(list).map(([k, make]) => [k, stocked(k, make as () => Model)])) as Partial<Record<K, () => Model>>;
/** Fetch everything whose name starts so. */
export const wantAll = (start: string) => want(Object.keys(files).filter((n) => n.startsWith(start)));
/** Makes of this model one whose skin comes off the shelf. `name` is what its file is called, and says nothing to anybody else. */
export const stocked = <M extends Model>(name: string, make: () => M) => (): M => {
  const m = make(), clay = m.root.userData.clay as Clay | undefined; m.root.userData.stock = name; if (!files[name] || !clay || clay.empty) return m;
  want([name]); const it = shelf.get(name)!, all = jointsOf(m), work = clay.ahead.bind(clay);
  clay.ahead = (ms) => {
    if (clay['made']) return true;
    if (it.got) { it.out = open(it.got); it.got = undefined; }
    if (it.out) { const { skin, joints } = it.out; clay['joints'] = joints.map((i) => all[i]); clay['made'] = skin; return true; }
    return !it.lost && Number.isFinite(ms) && ms < 1000 && performance.now() - it.since < PATIENCE ? false : work(ms);
  };
  return m;
};
