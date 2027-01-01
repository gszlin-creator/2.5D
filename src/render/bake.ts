import * as THREE from 'three';

/* Working a skin out of clay takes too long to do while somebody waits. So a build works all of them out beforehand (tools/skins.mjs):
   the Merchant's go in the page as text, and everybody else's into small files of their own (larder.ts). While developing and in
   tests they are worked out live.
   A laid-in skin is four bytes of length, that much JSON, then the numbers, each as its step from the one before and with everything
   of one kind together, because that is what squeezes smallest. */

const WIDE = { color: 3, kind: 2, skinIndex: 4, skinWeight: 4 } as const, PARTS = Object.keys(WIDE) as (keyof typeof WIDE)[];
/** How each number is squeezed into a byte. Colours keep more of the dark end, where most of ours are. */
const IN = { color: (v: number) => Math.sqrt(v) * 255, kind: (v: number, a: number) => (a ? v * 255 : v), skinIndex: (v: number) => v, skinWeight: (v: number) => v * 255 };
const OUT = { color: (v: number) => (v / 255) ** 2, kind: (v: number, a: number) => (a ? v / 255 : v), skinIndex: (v: number) => v, skinWeight: (v: number) => v / 255 };
interface Head { n: number; tris: number; lo: number[]; size: number[]; /** Which of its model's joints carry it, in order. */ joints: number[]; /** Corners whose direction was set by hand, where a cloth closes on itself: number, x, y, z. */ set: number[] }

export function lay(g: THREE.BufferGeometry, joints: number[] = []): Uint8Array {
  const pos = g.attributes.position.array, n = pos.length / 3, index = g.index!.array, tris = index.length; if (n > 65535) throw new Error('Too fine a skin to lay in');
  g.computeBoundingBox(); const { min, max } = g.boundingBox!, lo = min.toArray(), size = max.clone().sub(min).toArray().map((v) => v || 1);
  const many = n * 3 + tris, body = new Uint8Array(many * 2 + n * 13); let at = 0, was = 0;
  const word = (v: number) => { const d = (v - was) & 65535; body[at] = d & 255; body[many + at++] = d >> 8; was = v; };
  for (let a = 0; a < 3; a++) for (let i = 0; i < n; i++) word(Math.round(((pos[i * 3 + a] - lo[a]) / size[a]) * 65535));
  for (const v of index) word(v);
  at = many * 2; was = 0;
  for (const p of PARTS) { const s = g.attributes[p].array, w = WIDE[p]; for (let a = 0; a < w; a++) for (let i = 0; i < n; i++) { const v = Math.round(IN[p](s[i * w + a], a)); if (!(v >= 0 && v <= 255)) throw new Error(`${p} does not fit: ${s[i * w + a]}`); body[at++] = v - was; was = v; } }
  const join = (set: number[]) => { const head = new TextEncoder().encode(JSON.stringify({ n, tris, lo, size, joints, set } satisfies Head)), all = new Uint8Array(4 + head.length + body.length); new DataView(all.buffer).setUint32(0, head.length, true); all.set(head, 4); all.set(body, 4 + head.length); return all; };
  // whatever cannot be told from the shape alone
  const N = g.attributes.normal, M = open(join([])).skin.attributes.normal, set: number[] = [];
  for (let i = 0; i < n; i++) if (N.getX(i) * M.getX(i) + N.getY(i) * M.getY(i) + N.getZ(i) * M.getZ(i) < 0.98) set.push(i, ...[N.getX(i), N.getY(i), N.getZ(i)].map((v) => Math.round(v * 1000) / 1000));
  return join(set);
}

export function open(all: Uint8Array): { skin: THREE.BufferGeometry; joints: number[] } {
  const long = new DataView(all.buffer, all.byteOffset).getUint32(0, true), { n, tris, lo, size, joints, set } = JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + long))) as Head, body = all.subarray(4 + long);
  const many = n * 3 + tris, skin = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), index = new Uint16Array(tris); let at = 0, was = 0;
  const word = () => { was = (was + body[at] + (body[many + at++] << 8)) & 65535; return was; };
  for (let a = 0; a < 3; a++) for (let i = 0; i < n; i++) pos[i * 3 + a] = lo[a] + (word() / 65535) * size[a];
  for (let i = 0; i < tris; i++) index[i] = word();
  skin.setAttribute('position', new THREE.BufferAttribute(pos, 3)); at = many * 2; was = 0;
  for (const p of PARTS) {
    const w = WIDE[p], o = p === 'skinIndex' ? new Uint16Array(n * w) : new Float32Array(n * w); for (let a = 0; a < w; a++) for (let i = 0; i < n; i++) { was = (was + body[at++]) & 255; o[i * w + a] = OUT[p](was, a); }
    if (p === 'skinWeight') for (let i = 0; i < o.length; i += 4) { const sum = o[i] + o[i + 1] + o[i + 2] + o[i + 3] || 1; for (let k = 0; k < 4; k++) o[i + k] /= sum; }
    skin.setAttribute(p, new THREE.BufferAttribute(o, w));
  }
  skin.setIndex(new THREE.BufferAttribute(index, 1)); skin.computeVertexNormals(); const N = skin.attributes.normal; for (let i = 0; i < set.length; i += 4) N.setXYZ(set[i], set[i + 1], set[i + 2], set[i + 3]);
  return { skin, joints };
}

/** The same as text, for carrying in the page itself. */
export function pack(g: THREE.BufferGeometry) { let s = ''; for (const v of lay(g)) s += String.fromCharCode(v); return btoa(s); }
export const unpack = (s: string) => { const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < b.length; i++) b[i] = t.charCodeAt(i); return open(b).skin; };
