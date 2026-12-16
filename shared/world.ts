// Monde d'une manche : carte + objets placés au hasard à partir d'une graine.
// Client et serveur exécutent ce même code avec la même graine, donc obtiennent exactement le même décor.
import { boxAt, fits, rayBox, type Box } from './physics.ts';
import { PROPS } from './props.ts';
import type { MapDef } from './maps/index.ts';

export interface Decor { type: string; x: number; y: number; z: number; yaw: number }
export interface World { map: MapDef; decor: Decor[]; decorBoxes: Box[]; boxes: Box[] }

export function rng(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const q = (v: number) => Math.round(v * 1000) / 1000;

/** kinds > 0 : la manche n'utilise que ce nombre de types d'objets (mode Clones). */
export function buildWorld(map: MapDef, seed: number, kinds = 0): World {
  const rnd = rng(seed), decor: Decor[] = [], decorBoxes: Box[] = [];
  const boxes = map.solids.slice();
  let only: string[] | null = null;
  if (kinds) { const all = [...new Set(map.zones.flatMap(z => z.types))].filter(t => PROPS[t].h <= 1.7); only = Array.from({ length: kinds }, () => all.splice(Math.floor(rnd() * all.length), 1)[0]); }
  for (const zn of map.zones) {
    const want = zn.n * map.density, n = Math.floor(want) + (rnd() < want % 1 ? 1 : 0);
    const pool = (only ?? zn.types).filter(t => PROPS[t].h <= (zn.maxH ?? 99));
    if (pool.length) for (let i = 0; i < n; i++) {
      for (let tries = 0; tries < 14; tries++) {
        const d = PROPS[pool[Math.floor(rnd() * pool.length)]];
        const x = q(zn.x0 + d.r + rnd() * Math.max(0, zn.x1 - zn.x0 - 2 * d.r)), z = q(zn.z0 + d.r + rnd() * Math.max(0, zn.z1 - zn.z0 - 2 * d.r));
        const yaw = q(Math.round(rnd() * 8) * (Math.PI / 4) + (rnd() - 0.5) * 0.5);
        if (map.clear.some(c => x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1)) continue;
        if (Math.abs(x - map.hunterSpawn[0]) < 3.6 && Math.abs(z - map.hunterSpawn[2]) < 3) continue;
        if (map.propSpawns.some(s => Math.abs(x - s[0]) < 1.6 && Math.abs(z - s[2]) < 1.6)) continue;
        if (!fits(boxes, x, zn.y + 0.01, z, d.r + 0.08, d.h + 0.05)) continue;
        // l'objet doit reposer entièrement sur une surface, pas dépasser dans le vide
        if (![[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([a, b]) => !fits(map.solids, x + a * d.r * 0.7, zn.y - 0.1, z + b * d.r * 0.7, 0.05, 0.08))) continue;
        decor.push({ type: d.id, x, y: zn.y, z, yaw });
        const bx = boxAt(x, zn.y, z, d.r, d.h);
        decorBoxes.push(bx); boxes.push(bx);
        break;
      }
    }
  }
  return { map, decor, decorBoxes, boxes };
}

export interface RayHit { t: number; kind: 'solid' | 'decor' | 'none'; index: number }
export function castWorld(w: World, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number): RayHit {
  let best: RayHit = { t: max, kind: 'none', index: -1 };
  w.map.solids.forEach((b, i) => { const t = rayBox(b, ox, oy, oz, dx, dy, dz); if (t < best.t) best = { t, kind: 'solid', index: i }; });
  w.decorBoxes.forEach((b, i) => { const t = rayBox(b, ox, oy, oz, dx, dy, dz); if (t < best.t) best = { t, kind: 'decor', index: i }; });
  return best;
}
export function roomAt(map: MapDef, x: number, z: number) { return map.rooms.find(r => x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1)?.name ?? ''; }
