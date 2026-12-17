// Vérifie que chaque course est réellement faisable : un robot la court avec la vraie physique et les vrais obstacles.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../shared/race/levels.ts';
import { dynBoxes, hazard, dryLedge, makeWalls, realDoors, RUN, waterAt, type Level } from '../shared/race/engine.ts';
import { fits, hits, stepBody, type Body, type Box } from '../shared/physics.ts';

function run(l: Level, delay: number): { ok: boolean; time: number; falls: number; where: string } {
  const real = realDoors(l, 3), route = l.route.length ? l.route.slice() : [...new Set(l.doors.map(d => d.row))].flatMap(r => { const d = l.doors.find((q, i) => q.row === r && real.has(i))!.box, x = (d.x0 + d.x1) / 2; return [[x, d.z0 + 2.5], [x, d.z0 - 1.5]] as [number, number][]; }).concat([[0, -96]]);
  const statics = [...l.solids, ...l.doors.filter((_, i) => !real.has(i)).map(d => d.box)], s = l.start(2), b: Body = { x: s[0], y: s[1], z: s[2], vx: 0, vy: 0, vz: 0, r: RUN.r, h: RUN.h, ground: true };
  let wp = 0, cp = -1, stun = 0, imm = 0, falls = 0, idle = 0, carry: { m: unknown; b: Box } | null = null; const D = 1 / 60;
  for (let t = delay; t < l.time; t += D) {
    const dyn = dynBoxes(l, t, [], b.z), boxes = [...statics, ...dyn.map(d => d.b)];
    if (carry) { const n = dyn.find(d => d.m === carry!.m); if (n) { b.x += n.b.x0 - carry.b.x0; b.y += n.b.y1 - carry.b.y1; b.z += n.b.z0 - carry.b.z0; } }
    const [tx, tz] = route[wp], dx = tx - b.x, dz = tz - b.z, L = Math.hypot(dx, dz); if (L < 0.9 && wp < route.length - 1) { wp++; continue; }
    const ux = dx / L, uz = dz / L, has = (d: number, T: number, up: number, bx: Box[]) => bx.some(q => q.y1 < b.y + up && q.y1 > b.y - 5 && b.x + ux * d > q.x0 + 0.1 && b.x + ux * d < q.x1 - 0.1 && b.z + uz * d > q.z0 + 0.1 && b.z + uz * d < q.z1 - 0.1) && T >= 0;
    let go = 1; stun -= D; imm -= D;
    if (b.ground && stun <= 0) {
      const edge = !has(0.75, 0, 0.5, boxes), later = [...statics, ...dynBoxes(l, t + 0.62, [], b.z).filter(d => !carry || d.m !== carry.m).map(d => d.b)], wall = boxes.some(q => q.y1 > b.y + 0.46 && q.y1 < b.y + 1.8 && hits(q, b.x + ux * 0.7, b.y + 0.05, b.z + uz * 0.7, b.r, b.h));
      const soon = [0.12, 0.2, 0.3].some(k => hazard(l, t + k, { ...b, x: b.x + b.vx * k, z: b.z + b.vz * k })) && !hazard(l, t + 0.3, { ...b, y: b.y + 1.5 });
      // prudence : si un obstacle va balayer la suite mais pas ici, on attend
      const at = (d: number, T: number) => hazard(l, t + T, { ...b, x: b.x + ux * d, z: b.z + uz * d }), danger = [0.15, 0.3, 0.45, 0.6].some(k => at(k * RUN.speed, k) || at(k * RUN.speed * 0.6, k)), safe = ![0.15, 0.3, 0.45, 0.6].some(k => at(0, k));
      if (danger && safe && !soon) go = 0;
      if (Math.hypot(b.vx, b.vz) < 0.5) { idle += D; if (idle > 5 && wp > 0) { wp--; idle = 0; } } else idle = 0;
      if (danger && safe && !soon) go = 0; else if (edge && ![2, 2.6, 3.2, 3.8, 4.4, 5].some(d => d < 2.1 + Math.hypot(b.vx, b.vz) * 0.45 && has(d, 1, 1.5, later))) go = 0; else if (edge || wall || (soon && !(danger && safe))) { b.vy = RUN.jump; b.ground = false; }
    }
    const k = Math.min(1, D * (stun > 0 ? 0.5 : b.on?.slip ? 1.6 : b.ground ? 12 : 4)), belt = b.on?.belt ?? [0, 0];
    b.vx += (ux * RUN.speed * go - b.vx) * k; b.vz += (uz * RUN.speed * go - b.vz) * k;
    const vx = b.vx, vz = b.vz; b.vx += belt[0]; b.vz += belt[1]; stepBody(b, boxes, D, RUN.gravity); if (b.vx) b.vx = vx; if (b.vz) b.vz = vz;
    const on = dyn.find(d => d.b === b.on); carry = on ? { m: on.m, b: on.b } : null;
    const h = imm <= 0 ? hazard(l, t, b) : null; if (h) { Object.assign(b, h); b.ground = false; stun = RUN.stun; imm = 0.9; carry = null; }
    l.checkpoints.forEach((c, i) => { if (i > cp && b.z < c.z && b.y > c.y - 1.5) cp = i; });
    if (l.finish && hits(l.finish, b.x, b.y, b.z, b.r, b.h) && b.ground) return { ok: true, time: t - delay, falls, where: '' };
    if (b.y < waterAt(l, t)) { if (l.rise) return { ok: false, time: t, falls, where: `noyé au point ${wp}` }; falls++; const c = cp >= 0 ? l.checkpoints[cp].at : s; Object.assign(b, { x: c[0], y: c[1], z: c[2], vx: 0, vy: 0, vz: 0, ground: true }); carry = null; wp = Math.max(0, route.findIndex(r => r[1] < c[2] - 0.5)); }
  }
  return { ok: false, time: l.time, falls, where: `point ${wp} ${[b.x, b.y, b.z].map(v => v.toFixed(1))}` };
}
for (const l of LEVELS.filter(l => l.kind === 'race')) test(`${l.name} : faisable dans le temps imparti`, () => {
  const r = [0, 0.7, 1.9, 3.1, 4.3].map(d => run(l, d)); console.log(l.id, r.map(q => `${q.ok ? q.time.toFixed(0) + 's' : 'ÉCHEC ' + q.where} (${q.falls} chutes)`).join(' | '));
  assert.ok(r.filter(q => q.ok).length >= 4, JSON.stringify(r));
});
test('départs sans collision, au-dessus du vide interdit', () => { for (const l of LEVELS) for (let i = 0; i < 12; i++) { const [x, y, z] = l.start(i), bx = [...l.solids, ...l.tiles]; assert.ok(fits(bx, x, y + 0.01, z, RUN.r, RUN.h), `${l.id} ${i}`); assert.ok(!fits(bx, x, y - 0.1, z, RUN.r, 0.05), `${l.id} ${i} sol`); assert.ok(!hazard(l, 0, { x, y, z, vx: 0, vy: 0, vz: 0, r: RUN.r, h: RUN.h, ground: true }), `${l.id} ${i} obstacle`); } });
test('survie : rester planté fait perdre', () => {
  const b = LEVELS.find(l => l.id === 'balai')!; for (let i = 0; i < 12; i++) { const [x, y, z] = b.start(i); let hit = false; for (let t = 0; t < 12 && !hit; t += 1 / 60) hit = !!hazard(b, t, { x, y, z, vx: 0, vy: 0, vz: 0, r: RUN.r, h: RUN.h, ground: true }); assert.ok(hit); }
  const m = LEVELS.find(l => l.id === 'murs')!, w = makeWalls(m, 9); assert.deepEqual(w, makeWalls(m, 9)); assert.ok(w.every(q => q.low || q.holes.length > 0));
});
test('marée : on réapparaît toujours au sec, sur une marche fixe', () => { const l = LEVELS.find(q => q.id === 'maree')!; for (let t = 0; t < l.time; t += 2) for (const k of [0, 5, 12, 99]) { const w = waterAt(l, t), [x, y, z] = dryLedge(l, k, w); assert.ok(y > w + 1, `${t} ${k}`); assert.ok(!fits(l.solids, x, y - 0.1, z, RUN.r, 0.05) && fits(l.solids, x, y + 0.01, z, RUN.r, RUN.h)); } });

test('Balai fou : jouable en sautant au bon moment, de plus en plus dur', () => {
  const l = LEVELS.find(q => q.id === 'balai')!, times = [0, 3, 5, 8, 11].map(i => {
    const s = l.start(i), b: Body = { x: s[0], y: s[1], z: s[2], vx: 0, vy: 0, vz: 0, r: RUN.r, h: RUN.h, ground: true };
    for (let t = 0; t < l.time; t += 1 / 60) { if (b.ground && [0.14, 0.2, 0.26].some(k => hazard(l, t + k, b))) { b.vy = RUN.jump; b.ground = false; } stepBody(b, l.solids, 1 / 60, RUN.gravity); if (hazard(l, t, b)) return t; } return l.time;
  }); console.log('balai', times.map(t => t.toFixed(0) + 's').join(' ')); assert.ok(times.every(t => t > 25), times.join());
});
