import * as THREE from 'three';

/* Working a skin out of clay takes too long to do while somebody waits for the game to open. So a build works out the
   Merchant's beforehand (vite.config.ts) and carries it as text. While developing and in tests it is worked out live. */

const PARTS = ['color', 'kind', 'skinIndex', 'skinWeight'] as const, WIDE = { color: 3, kind: 2, skinIndex: 4, skinWeight: 4 };
/** How each number is squeezed into a byte. Colours keep more of the dark end, where most of ours are. */
const IN = { color: (v: number) => Math.sqrt(v) * 255, kind: (v: number, i: number) => (i % 2 ? v * 255 : v), skinIndex: (v: number) => v, skinWeight: (v: number) => v * 255 };
const OUT = { color: (v: number) => (v / 255) ** 2, kind: (v: number, i: number) => (i % 2 ? v / 255 : v), skinIndex: (v: number) => v, skinWeight: (v: number) => v / 255 };

export function pack(g: THREE.BufferGeometry): string {
  const pos = g.attributes.position.array, n = pos.length / 3, index = g.index!.array; if (n > 65535) throw new Error('Too fine a skin to pack');
  g.computeBoundingBox(); const { min, max } = g.boundingBox!, lo = min.toArray(), size = max.clone().sub(min).toArray().map((v) => v || 1);
  const words = new Uint16Array(pos.length + index.length), bytes = new Uint8Array(n * 13); let at = 0, was = 0;
  // the corners go one axis at a time and the triangles as steps from one to the next, because that packs far smaller
  for (let a = 0; a < 3; a++) for (let i = 0; i < n; i++) { const v = Math.round(((pos[i * 3 + a] - lo[a]) / size[a]) * 65535); words[at++] = v - was; was = v; }
  for (const v of index) { words[at++] = v - was; was = v; }
  at = 0; for (const p of PARTS) { const s = g.attributes[p].array; for (let i = 0; i < s.length; i++) { const v = Math.round(IN[p](s[i], i)); if (v < 0 || v > 255) throw new Error(`${p} does not fit: ${s[i]}`); bytes[at++] = v; } }
  const text = (b: Uint8Array) => { let s = ''; for (const v of b) s += String.fromCharCode(v); return btoa(s); };
  return JSON.stringify({ n, lo, size, words: text(new Uint8Array(words.buffer)), bytes: text(bytes) });
}

export function unpack(s: string): THREE.BufferGeometry {
  const d = JSON.parse(s) as { n: number; lo: number[]; size: number[]; words: string; bytes: string }, raw = (t: string) => { const b = atob(t), o = new Uint8Array(b.length); for (let i = 0; i < o.length; i++) o[i] = b.charCodeAt(i); return o; };
  const words = new Uint16Array(raw(d.words).buffer), bytes = raw(d.bytes), g = new THREE.BufferGeometry(), pos = new Float32Array(d.n * 3), index = new Uint16Array(words.length - pos.length); let at = 0, was = 0;
  for (let a = 0; a < 3; a++) for (let i = 0; i < d.n; i++) { was = (was + words[at++]) & 65535; pos[i * 3 + a] = d.lo[a] + (was / 65535) * d.size[a]; }
  for (let i = 0; i < index.length; i++) { was = (was + words[at++]) & 65535; index[i] = was; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); at = 0;
  for (const p of PARTS) { const o = p === 'skinIndex' ? new Uint16Array(d.n * 4) : new Float32Array(d.n * WIDE[p]); for (let i = 0; i < o.length; i++) o[i] = OUT[p](bytes[at++], i); if (p === 'skinWeight') for (let i = 0; i < o.length; i += 4) { const sum = o[i] + o[i + 1] + o[i + 2] + o[i + 3] || 1; for (let k = 0; k < 4; k++) o[i + k] /= sum; } g.setAttribute(p, new THREE.BufferAttribute(o, WIDE[p])); }
  g.setIndex(new THREE.BufferAttribute(index, 1)); g.computeVertexNormals(); return g;
}
