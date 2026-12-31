import type * as THREE from 'three';
import type { RegionId } from '../sim/data';
import type { SpotId } from '../sim/work';
import type { View } from './lens';
import { type Building, den, quay, seam } from './painted';
import { type PlaceId, overhead, warren } from './haunts';
import { bell, loft, row, shelf, wreck } from './places';
import type { Plot } from './world';

/* Where he works when he is not fighting: a jetty, a seam in a pit wall and the inside of his own sack (painted.ts).
   A site holds no rules. One with a `view` is seen through the Lens. A new place is one entry in SITES. */

export interface Site {
  group: THREE.Group;
  /** The road region round it, or none for a room of its own. */
  region: RegionId | null;
  /** Where he stands, which way he faces, and [yaw, pitch, zoom] of the camera. look: where it aims, from his feet. */
  spot: THREE.Vector3; turn: number; shot: readonly [number, number, number]; look: THREE.Vector3;
  /** Two lamps: position and strength. None for a site with a view. */
  lights: [THREE.Vector3, number, number][];
  /** What it asks of the ground round it, and the small lights it brings. */
  plot: Plot;
  /** How wide a patch is kept clear of plants. */
  clear: number;
  /** k runs 0..1 to the next haul. rod is the end of his rod, where he is a solid figure and holds one. */
  update(t: number, k: number, rod?: THREE.Vector3 | null): void;
  /** Seen through the Lens: how. He is then a solid figure, and the site brings all of its own light. */
  view?: View;
  /** Told the size of the picture in its own pixels. */
  resize?(w: number, h: number): void;
  /** Where a fish comes up, from his feet. */
  catch?: THREE.Vector3;
  /** What comes up, if it is not a fish. */
  brings?: 'egg' | 'cap';
  /** Something that wears away with every haul, n being hauls so far. Live, it says where the piece came off and whether that was the last one. */
  wear?(n: number, live: boolean): { at: THREE.Vector3; through: boolean } | null;
}

/** Where he can be when he is not on the road: at work, or among people. */
export type SiteId = SpotId | PlaceId;
export const SITES: Record<SiteId, () => Site | Building> = { quay, seam, den, loft, shelf, row, wreck, bell, city: overhead, warren };
