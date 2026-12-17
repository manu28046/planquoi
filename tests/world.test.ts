import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWorld, rng } from '../shared/world.ts';
import { MAPS } from '../shared/maps/index.ts';
import { PROPS } from '../shared/props.ts';
import { fits, hits, overflow, placeBig, rayForm, stepBody, unstick, type Body } from '../shared/physics.ts';
import { BLOB, GRAVITY, JUMP_V } from '../shared/rules.ts';

for (const map of MAPS) {
  test(`${map.id} : décor identique pour une même graine, sans chevauchement`, () => {
    const a = buildWorld(map, 42), b = buildWorld(map, 42);
    assert.deepEqual(a.decor, b.decor);
    assert.notDeepEqual(a.decor, buildWorld(map, 43).decor);
    for (let s = 0; s < 20; s++) {
      const w = buildWorld(map, s);
      assert.ok(w.decor.length > 65, `assez d'objets (${w.decor.length})`);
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

/** Joueurs fous : déplacements, sauts, rebonds, changements de taille et positions arrondies, comme sur le réseau. */
function wander(map: (typeof MAPS)[number], seed: number, steps: number, gravity: number): string | null {
  const w = buildWorld(map, seed), rnd = rng(seed + 999), types = Object.values(PROPS), s = map.propSpawns[seed % map.propSpawns.length];
  const b: Body = { x: s[0], y: s[1], z: s[2], vx: 0, vy: 0, vz: 0, r: BLOB.r, h: BLOB.h, ground: true };
  let a = 0, sp = 6;
  for (let i = 0; i < steps; i++) {
    if (rnd() < 0.02) { a = rnd() * 6.28; sp = 4 + rnd() * 12; }
    if (b.ground && rnd() < 0.1) { b.vy = JUMP_V; b.ground = false; }
    if (rnd() < 0.004) { const d = types[Math.floor(rnd() * types.length)], p = unstick(w.boxes, b.x, b.y, b.z, d.r, d.h); if (p) { Object.assign(b, p); b.r = d.r; b.h = d.h; } }
    if (rnd() < 0.02) { b.x = Math.round(b.x * 1000) / 1000; b.y = Math.round(b.y * 1000) / 1000; b.z = Math.round(b.z * 1000) / 1000; }
    const px = b.x, py = b.y, pz = b.z;
    b.vx = Math.cos(a) * sp; b.vz = Math.sin(a) * sp; stepBody(b, w.boxes, 1 / 60, gravity);
    const q = map.bounds, at = `graine ${seed} pas ${i} : ${[px, py, pz].map(v => v.toFixed(3))} -> ${[b.x, b.y, b.z].map(v => v.toFixed(3))}`;
    if (b.x < q.x0 || b.x > q.x1 || b.z < q.z0 || b.z > q.z1 || b.y < -0.1) return 'hors carte, ' + at;
    if (Math.hypot(b.x - px, b.z - pz) > 0.6 || Math.abs(b.y - py) > 0.8) return 'téléportation, ' + at;
    if (b.ground && b.y >= 11.9 && b.y <= 12.1 && map.solids.some((m, k) => map.itemOf[k] < 0 && m.y1 > 11.8 && m.y0 > -1 && hits(m, b.x, b.y - 0.2, b.z, b.r, 0.1))) return 'debout sur un mur, ' + at;
  }
  return null;
}
for (const map of MAPS) test(`${map.id} : impossible de sortir de la carte ou de monter sur les murs`, () => {
  const bad: string[] = [];
  for (let s = 0; s < 60; s++) { const r = wander(map, s, 9000, s % 3 ? GRAVITY : GRAVITY * 0.32); if (r) bad.push(r); }
  assert.deepEqual(bad, []);
});

for (const map of MAPS) test(`${map.id} : on peut devenir tous les meubles`, () => {
  assert.equal(map.itemOf.length, map.solids.length);
  const un = map.items.filter(i => i.name === 'Bloc').map(i => `${i.x.toFixed(1)},${i.y.toFixed(1)},${i.z.toFixed(1)}`); assert.deepEqual(un, [], 'meubles sans nom');
  for (const it of map.items) { const p = PROPS[it.id]; assert.ok(p.parts.length && p.hit!.length && p.r <= 2.1 && p.h <= 7 && p.vh! < 40, it.name); }
  // seuls le sol, les murs et les clôtures n'appartiennent à aucun meuble : tous montent à 12 ou plus, sont au-dessus d'une porte, ou sous le sol
  const lost = map.solids.filter((b, i) => map.itemOf[i] < 0 && b.y1 > 0 && b.y1 < 7); assert.deepEqual(lost, []);
});

test('tir sur un meuble : les boîtes tournent avec lui et on tire entre les pieds d’une table', () => {
  const t = Object.values(PROPS).find(p => p.name === 'Table à manger')!;
  assert.ok(rayForm(t, 0, 0, 0, 0, 0, 6, 20, 0, 0, -1) < 20); assert.equal(rayForm(t, 0, 0, 0, 0, 0, 2, 20, 0, 0, -1), Infinity);
  const a = rayForm(t, 0, 0, 0, 0, 0, 6, 20, 0, 0, -1), b = rayForm(t, 0, 0, 0, Math.PI / 2, 0, 6, 20, 0, 0, -1); assert.ok(Math.abs(a - 16) < 0.01 && Math.abs(b - 13) < 0.01, `${a} ${b}`);
});

test('meuble géant : placé entièrement dans la carte, sans traverser un mur', () => {
  let placed = 0;
  for (const map of MAPS) { const w = buildWorld(map, 4), walls = map.solids.filter((_, i) => map.itemOf[i] < 0); for (const it of map.items) for (const s of [...map.propSpawns, [map.bounds.x0 + 3, 0, map.bounds.z0 + 3]]) { if (!fits(w.boxes, s[0], s[1] + 0.01, s[2], 0.42, 1.1)) continue; const p = placeBig(PROPS[it.id], w.boxes, walls, map.bounds, s[0], s[1], s[2]); if (!p) continue; placed++; assert.ok(overflow(PROPS[it.id], 0, map.bounds, p.x, p.z) <= 0); assert.ok(fits(w.boxes, p.x, p.y + 0.01, p.z, PROPS[it.id].r, PROPS[it.id].h)); } }
  assert.ok(placed > 1500, String(placed));
});
