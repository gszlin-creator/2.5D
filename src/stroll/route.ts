import * as THREE from 'three';

/* A way through a place, up stairs and round corners. The same walker as on the road, but the road is a line in space:
   straights joined by arcs, laid on ground whose height is known everywhere, with a camera that has its own instructions
   for every part of it. Nothing here draws anything, so all of it can be tested. */

export interface Step { x: number; z: number; /** How wide the corner here is cut. */ r?: number }
export interface Flight { /** Bottom and top, in z. He climbs away from us. */ z0: number; z1: number; y0: number; y1: number; n: number }
export interface Shot { /** How far along. */ s: number; /** Where the camera stands from him: round (0 is towards us, a quarter turn is to his right hand if he faces away), up, and how far. */ yaw: number; pitch: number; dist: number; /** How far above his feet it looks, and how far ahead of him. */ up?: number; ahead?: number }
export interface Spot { x: number; y: number; z: number; /** Which way the way runs here. */ dx: number; dz: number }

const GAP = 0.05;
export class Route {
  private pts: [number, number, number, number][] = []; readonly length: number;
  constructor(corners: Step[], readonly ground: (x: number, z: number) => number, private shots: Shot[] = []) {
    const lay = (x: number, z: number, dx: number, dz: number) => this.pts.push([x, z, dx, dz]);
    let [px, pz] = [corners[0].x, corners[0].z], left = 0;
    const line = (x: number, z: number) => { const l = Math.hypot(x - px, z - pz), dx = (x - px) / l, dz = (z - pz) / l; let d = left; for (; d < l; d += GAP) lay(px + dx * d, pz + dz * d, dx, dz); left = d - l; px = x; pz = z; };
    corners.slice(1).forEach((b, i) => {
      const a = corners[i], c = corners[i + 2]; if (!c || !b.r) return line(b.x, b.z);
      const u = new THREE.Vector2(b.x - a.x, b.z - a.z).normalize(), v = new THREE.Vector2(c.x - b.x, c.z - b.z).normalize(), turn = Math.atan2(u.x * v.y - u.y * v.x, u.dot(v)), cutBack = b.r * Math.tan(Math.abs(turn) / 2);
      line(b.x - u.x * cutBack, b.z - u.y * cutBack);
      const way = Math.sign(turn), ox = px - u.y * way * b.r, oz = pz + u.x * way * b.r, l = Math.abs(turn) * b.r, from = Math.atan2(pz - oz, px - ox); let d = left;
      for (; d < l; d += GAP) { const q = from + (d / b.r) * way; lay(ox + Math.cos(q) * b.r, oz + Math.sin(q) * b.r, -Math.sin(q) * way, Math.cos(q) * way); }
      left = d - l; px = b.x + v.x * cutBack; pz = b.z + v.y * cutBack;
    });
    this.length = (this.pts.length - 1) * GAP;
  }
  /** Where the way is after so many units, and how high he rides there: he feels a flight as a slope, and only his feet find the treads. */
  at(s: number, out: Spot = { x: 0, y: 0, z: 0, dx: 1, dz: 0 }): Spot {
    const f = Math.min(this.pts.length - 1.001, Math.max(0, s / GAP)), i = Math.floor(f), k = f - i, a = this.pts[i], b = this.pts[i + 1];
    out.x = a[0] + (b[0] - a[0]) * k; out.z = a[1] + (b[1] - a[1]) * k; const dx = a[2] + (b[2] - a[2]) * k, dz = a[3] + (b[3] - a[3]) * k, l = Math.hypot(dx, dz); out.dx = dx / l; out.dz = dz / l;
    let y = 0; for (let n = -4; n <= 4; n++) y += this.ground(out.x + out.dx * n * 0.11, out.z + out.dz * n * 0.11); out.y = y / 9; return out;
  }
  /** How far along the way comes closest to a place. */
  near(x: number, z: number) { let best = 0, d = 1e9; this.pts.forEach((p, i) => { const q = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (q < d) { d = q; best = i; } }); return best * GAP; }
  /** Whether he is on a flight here, and which way it goes: 1 climbing as he goes on, -1 dropping. */
  slope(s: number) { const a = this.at(s - 0.6).y, b = this.at(s + 0.6).y; return Math.abs(b - a) < 0.25 ? 0 : Math.sign(b - a); }
  /** The camera's orders here, eased from one to the next. */
  shot(s: number): Required<Shot> {
    const S = this.shots; let i = S.findIndex((q) => q.s > s); if (i < 0) i = S.length; const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i)], w = Math.max(1e-6, b.s - a.s), u = Math.min(1, Math.max(0, (s - a.s) / w)), k = u * u * (3 - 2 * u), m = (p: number, q: number) => p + (q - p) * k;
    return { s, yaw: m(a.yaw, b.yaw), pitch: m(a.pitch, b.pitch), dist: m(a.dist, b.dist), up: m(a.up ?? 1.6, b.up ?? 1.6), ahead: m(a.ahead ?? 0.8, b.ahead ?? 0.8) };
  }
}
/** Ground that climbs away from us in flights, with a level between each and the next. */
export const terraces = (flights: Flight[]) => (_x: number, z: number) => {
  let y = flights[0].y0; for (const f of flights) { if (z > f.z0) break; y = z <= f.z1 ? f.y1 : f.y0 + (f.y1 - f.y0) * Math.min(1, (Math.floor(((f.z0 - z) / (f.z0 - f.z1)) * f.n + 1e-6) + 1) / f.n); } return y;
};

/** Getting about. He sets off, hurries if there is far to go, slows for stairs, and stops where he was sent. */
export class Walker {
  s: number; private to: number; v = 0; legs = 0; way: 1 | -1 = 1; hurry = false;
  constructor(readonly route: Route, at = 0) { this.s = this.to = at; }
  get going() { return Math.abs(this.to - this.s) > 0.02; }
  get left() { return Math.abs(this.to - this.s); }
  send(s: number) { this.to = Math.min(this.route.length, Math.max(0, s)); if (this.going) this.way = this.to > this.s ? 1 : -1; this.hurry = false; }
  step(dt: number) {
    if (!this.going) { this.v = 0; this.hurry = false; return; }
    const stairs = this.route.slope(this.s) !== 0, top = (stairs ? 2.3 : 3.1) * (this.hurry ? 2 : 1), want = Math.min(top, 0.5 + this.left * 2.4);
    this.v += Math.max(-9 * dt, Math.min(7 * dt, want - this.v)); const d = Math.min(this.left, this.v * dt); this.s += d * this.way; this.legs += d * 5.8; if (this.left <= 0.02) this.s = this.to;
  }
}
