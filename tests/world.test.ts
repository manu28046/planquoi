import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWorld } from '../shared/world.ts';
import { MAPS } from '../shared/maps/index.ts';
import { PROPS } from '../shared/props.ts';
import { fits, stepBody, type Body } from '../shared/physics.ts';
import { BLOB, GRAVITY, JUMP_V } from '../shared/rules.ts';

for (const map of MAPS) {
  test(`${map.id} : décor identique pour une même graine, sans chevauchement`, () => {
    const a = buildWorld(map, 42), b = buildWorld(map, 42);
    assert.deepEqual(a.decor, b.decor);
    assert.notDeepEqual(a.decor, buildWorld(map, 43).decor);
    for (let s = 0; s < 20; s++) {
      const w = buildWorld(map, s);
      assert.ok(w.decor.length > 110, `assez d'objets (${w.decor.length})`);
      w.decor.forEach((d, i) => { const p = PROPS[d.type]; assert.ok(fits(w.boxes.filter(x => x !== w.decorBoxes[i]), d.x, d.y + 0.01, d.z, p.r, p.h)); });
      for (const [x, y, z] of [...map.propSpawns, map.hunterSpawn]) assert.ok(fits(w.boxes, x, y + 0.01, z, 0.6, 1.4), `départ libre ${x},${z} graine ${s}`);
    }
  });

  test(`${map.id} : toutes les surfaces sont accessibles en sautant`, () => {
    // inondation sur une grille : on passe à une case voisine si la marche fait moins que la hauteur de saut
    const C = 0.5, { x0, x1, z0, z1 } = map.bounds, key = (x: number, z: number, y: number) => `${x},${z},${y.toFixed(2)}`;
    const levels = new Map<string, number[]>();
    const tops = (ix: number, iz: number) => {
      const k = `${ix},${iz}`; let l = levels.get(k);
      if (!l) {
        const x = x0 + ix * C, z = z0 + iz * C;
        l = [...new Set(map.solids.filter(b => x > b.x0 - 0.3 && x < b.x1 + 0.3 && z > b.z0 - 0.3 && z < b.z1 + 0.3).map(b => b.y1))].filter(y => fits(map.solids, x, y + 0.01, z, BLOB.r - 0.02, BLOB.h));
        levels.set(k, l);
      }
      return l;
    };
    const start = map.hunterSpawn, todo: [number, number, number][] = [[Math.round((start[0] - x0) / C), Math.round((start[2] - z0) / C), 0]];
    const seen = new Set([key(...[todo[0][0], todo[0][1], 0] as const)]);
    while (todo.length) {
      const [ix, iz, y] = todo.pop()!;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [3, 0], [-3, 0], [0, 3], [0, -3]]) {
        const nx = ix + dx, nz = iz + dz;
        if (nx < 0 || nz < 0 || nx > (x1 - x0) / C || nz > (z1 - z0) / C) continue;
        for (const t of tops(nx, nz)) if (t - y <= 1.8 && !seen.has(key(nx, nz, t))) {
          if (Math.abs(dx) + Math.abs(dz) > 1 && !fits(map.solids, x0 + (ix + dx / 2) * C, Math.max(t, y) + 0.1, z0 + (iz + dz / 2) * C, 0.3, 1)) continue;
          seen.add(key(nx, nz, t)); todo.push([nx, nz, t]);
        }
      }
    }
    const bad = map.zones.filter(zn => { for (let x = zn.x0; x <= zn.x1; x += C / 2) for (let z = zn.z0; z <= zn.z1; z += C / 2) if (seen.has(key(Math.round((x - x0) / C), Math.round((z - z0) / C), zn.y))) return false; return true; }).map(z => z.name);
    assert.deepEqual(bad, []);
  });
}

test('physique : le saut atteint la hauteur prévue et on ne traverse pas les murs', () => {
  const b: Body = { x: 0, y: 0, z: 0, vx: 6, vy: JUMP_V, vz: 0, r: 0.4, h: 1, ground: true };
  const boxes = [{ x0: -50, x1: 50, y0: -1, y1: 0, z0: -50, z1: 50 }, { x0: 3, x1: 3.5, y0: 0, y1: 10, z0: -5, z1: 5 }];
  let top = 0;
  for (let i = 0; i < 120; i++) { b.vx = 6; stepBody(b, boxes, 1 / 60, GRAVITY); top = Math.max(top, b.y); }
  assert.ok(top > 1.85 && top < 2.1, `saut ${top}`);
  assert.ok(b.x < 2.61 && b.ground);
});
