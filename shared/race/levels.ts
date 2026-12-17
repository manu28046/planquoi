// Les épreuves. On court vers le nord (z décroissant). 1 unité ≈ 10 cm, décor fait d'objets de la maison agrandis.
import { box, cyl, cone, sph, torus, type Prim } from '../prims.ts';
import { PROPS } from '../props.ts';
import { Builder } from '../maps/builder.ts';
import type { Box } from '../physics.ts';
import type { Level, Mover } from './engine.ts';

const RED = '#ff5a3c', YEL = '#ffc531', MINT = '#3ecfa4', BLUE = '#4aa8ff', PINK = '#ff8fc0', VIO = '#9b78e8', CREAM = '#fff6e3', INK = '#2c3350', TOAST = '#e8ae62';
const mk = (x: number, y: number, z: number, w: number, h: number, d: number): Box => ({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2 });
/** Objet du catalogue agrandi, pour le décor. */
const giant = (type: string, x: number, y: number, z: number, s: number): Prim[] => PROPS[type].parts.map(p => ({ ...p, x: x + p.x * s, y: y + p.y * s, z: z + p.z * s, w: p.w * s, h: p.h * s, d: p.d * s, r: p.r ? p.r * s : p.r }));

class Course extends Builder {
  movers: Mover[] = []; checkpoints: Level['checkpoints'] = [];
  /** Plancher de z0 à z1 (z1 < z0), dessus à la hauteur y. */
  deck(z0: number, z1: number, x: number, w: number, y: number, c: string, o: Partial<Box> = {}) {
    this.block(x, y - 1.2, (z0 + z1) / 2, w, 1.2, z0 - z1, c, { r: 0.3, bounce: o.bounce }); Object.assign(this.solids.at(-1)!, o);
    if (o.slip) for (let i = 0; i < (z0 - z1) / 4; i++) this.draw(sph(x + ((i * 37) % 10 - 4.5) * w * 0.08, y - 0.04, z0 - 2 - i * 4, 1.6, 0.1, 1, '#ffffff'));
    if (o.belt) for (let z = z0 - 1.5; z > z1 + 1; z -= 2.5) this.draw(box(x, y, z, w * 0.8, 0.04, 0.5, INK, { r: 0.01 }));
    return this;
  }
  stairs(z0: number, z1: number, x: number, w: number, y0: number, y1: number, cs: string[], o: Partial<Box> = {}) {
    const n = Math.ceil(Math.abs(y1 - y0) / 0.4), d = (z0 - z1) / n;
    for (let i = 0; i < n; i++) { const y = y0 + ((y1 - y0) * (i + 1)) / n; this.block(x, y - 1.4, z0 - d * (i + 0.5), w, 1.4, d + 0.02, cs[i % cs.length], { r: 0.06 }); Object.assign(this.solids.at(-1)!, o); }
    return this;
  }
  check(z: number, y: number, x = 0, w = 12) {
    this.checkpoints.push({ z, y, at: [x, y, z - 1.2], w });
    for (const s of [-1, 1]) this.draw(cyl(x + s * w / 2, y, z, 0.4, 5, 0.4, INK), cone(x + s * w / 2 - 0.9, y + 3.6, z, 1.2, 1.6, 0.2, YEL, { rz: Math.PI / 2 }));
    return this.draw(box(x, y, z, w, 0.06, 1, YEL, { r: 0.02 }));
  }
  arrival(z: number, y: number, x = 0, w = 14): Box {
    for (const s of [-1, 1]) this.draw(cyl(x + s * w / 2, y, z, 1.4, 8, 1.4, RED), sph(x + s * w / 2, y + 7.6, z, 2, 2, 2, YEL));
    for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) this.draw(box(x - w / 2 + (i + 0.5) * w / 10, y + 6 + j * w / 10, z, w / 10, w / 10, 0.5, (i + j) % 2 ? CREAM : INK, { r: 0.04 }), box(x - w / 2 + (i + 0.5) * w / 10, y, z - 0.7 - j * 1.4, w / 10, 0.05, 1.4, (i + j) % 2 ? CREAM : INK, { r: 0.01 }));
    return mk(x, y - 1, z - 4.5, w, 8, 9);
  }
  plat(x: number, y: number, z: number, w: number, d: number, dx: number, dy: number, dz: number, period: number, phase: number, c: string) { this.movers.push({ k: 'plat', box: mk(x, y - 0.9, z, w, 0.9, d), dx, dy, dz, period, phase, c }); return this; }
  spin(x: number, y: number, z: number, L: number, w: number, arms = 2, phase = 0, c = TOAST, acc = 0) { this.movers.push({ k: 'spin', x, y: y + 0.35, z, L, w, acc, arms, th: 0.32, phase, c }); this.block(x, y, z, 1.1, 1.5, 1.1, RED, { r: 0.35 }); return this; }
  ham(x: number, y: number, z: number, axis: 'x' | 'z', period: number, phase: number, c = RED) { this.movers.push({ k: 'ham', x, y: y + 9.6, z, len: 8, axis, amp: 1.05, period, phase, R: 1.35, c }); for (const s of [-1, 1]) this.draw(cyl(x + (axis === 'x' ? 0 : s * 5), y - 3, z + (axis === 'x' ? s * 1.6 : 0), 0.5, 12.8, 0.5, INK)); this.draw(axis === 'x' ? box(x, y + 9.5, z, 0.5, 0.5, 3.6, INK) : box(x, y + 9.5, z, 10.4, 0.5, 0.5, INK)); return this; }
}
const grid = (z: number, y: number, w = 6): Level['start'] => i => [(i % w - (w - 1) / 2) * 1.7, y, z + Math.floor(i / w) * 1.8];
const KITCHEN = { top: '#4ab4f5', bottom: '#ffe9c7', fog: '#e6ecec', sun: '#fff0cf', ground: '#e6b98a' };

// ═════════ 1. PETIT-DÉJ CATASTROPHE ═════════
const a = new Course('petitdej');
a.deck(6, -12, 0, 17, 0, '#ffb45c').deck(-12, -42, 0, 17, 0, '#ffd27a').spin(-4, 0, -18, 6, 1.5).spin(4.5, 0, -27, 6, -1.7, 2, 1).spin(-3.5, 0, -36, 6, 1.9, 2, 2);
[[-46, 0], [-52, 0.33], [-58, 0.66]].forEach(([z, f], i) => { a.plat(-4, 0, z, 5.5, 4, 3, 0, 0, 5 - i * 0.4, f, TOAST).plat(4.5, 0, z, 5.5, 4, -3, 0, 0, 5.4 - i * 0.4, f + 0.2, TOAST); });
a.deck(-61, -70, 0, 17, 0, '#ffb45c').check(-64, 0);
a.deck(-70, -94, -4.5, 3, 0, '#e8ae62').deck(-70, -94, 4.5, 3, 0, '#e8ae62').ham(-4.5, 0, -76, 'x', 3.4, 0).ham(4.5, 0, -79, 'x', 3.1, 0.4, YEL).ham(-4.5, 0, -85, 'x', 2.9, 0.2, YEL).ham(4.5, 0, -88, 'x', 3.3, 0.7);
a.deck(-94, -102, 0, 17, 0, '#ffb45c').check(-97, 0).stairs(-102, -128, 0, 15, 0, 8, ['#fff1d6', '#ffd9a8']).deck(-128, -142, 0, 17, 8, '#ffb45c');
for (const [x, f] of [[-5, 0], [0, 0.35], [5, 0.7]]) a.movers.push({ k: 'ball', from: [x, 10, -132], to: [x, 1.3, -101], period: 4.6, phase: f, R: 1.3, c: '#ff9440' });
const aFin = a.arrival(-133.5, 8);
a.draw(...giant('mug', -20, -9, -18, 10), ...giant('cereal', 21, -9, -32, 10), ...giant('milk', -20, -9, -58, 11), ...giant('toaster', 22, -9, -70, 10), ...giant('apple', -19, -9, -88, 9), ...giant('kettle', 21, -9, -104, 10), ...giant('ketchup', -18, -9, -120, 12), ...giant('pan', 20, -9, -132, 11), ...giant('melon', 18, -9, 2, 9));

// ═════════ 2. GLISSADE MOUSSEUSE ═════════
const s = new Course('bain');
s.deck(6, -10, 0, 16, 10, '#8fe3dd').deck(-10, -38, 0, 12, 10, '#d8f6ff', { slip: true });
[[-16, 1, 0], [-22, -1, 0.5], [-28, 1, 0.25], [-34, -1, 0.75]].forEach(([z, d, f]) => s.movers.push({ k: 'pist', box: mk(-d * 8.2, 10, z, 4, 2.6, 3.4), dx: d * 4.4, period: 3.4, phase: f, c: d > 0 ? PINK : VIO }));
for (const [x, z] of [[-3, -42], [3, -42], [0, -48], [-3, -54], [3, -54]]) s.block(x, 8, z, 4.6, 1.4, 4, YEL, { r: 0.3, bounce: true }).draw(box(x, 9.2, z, 4.7, 0.5, 4.1, MINT, { r: 0.15 }));
s.deck(-57.5, -66, 0, 14, 10, '#8fe3dd').check(-60, 10).deck(-66, -90, 0, 11, 10, '#b7c4dd', { belt: [0, 3] }).spin(0, 10, -72, 5.2, 1.3, 2, 0, PINK).spin(0, 10, -83, 5.2, -1.6, 2, 1, PINK);
s.stairs(-90, -112, 0, 11, 10, 2, ['#d8f6ff', '#bfeaff'], { slip: true }).deck(-112, -120, 0, 14, 2, '#8fe3dd').check(-115, 2);
[[-2, -123.5], [2, -129], [-2, -134.5], [2, -140]].forEach(([x, z], i) => s.plat(x, 2, z, 6, 4, 0, 1.1, 0, 3.4, i * 0.25, YEL));
s.deck(-143.5, -156, 0, 16, 2, '#8fe3dd'); const sFin = s.arrival(-147.5, 2);
s.draw(...giant('duck', -19, -8, -14, 13), ...giant('shampoo', 18, -8, -30, 13), ...giant('paper', -18, -8, -52, 12), ...giant('brush', 18, -8, -62, 13), ...giant('sponge', -19, -8, -80, 14), ...giant('duck', 20, -8, -98, 13), ...giant('shampoo', -18, -8, -116, 12), ...giant('duck', 17, -8, -138, 12));

// ═════════ 3. PORTES PIÉGÉES ═════════
const p = new Course('portes'), pDoors: Level['doors'] = [], rows = [-14, -27, -40, -53, -66, -79];
p.deck(6, -33, 0, 20, 0, '#f3b6d2').deck(-36, -59.5, 0, 20, 0, '#cdb6ff').deck(-62.5, -86, 0, 20, 0, '#f3b6d2').deck(-86, -102, 0, 20, 0, '#ffd874');
rows.forEach((z, row) => {
  for (let i = 0; i <= 5; i++) p.block(-9 + i * 3.6, 0, z, i % 5 ? 0.5 : 2, 5, 0.9, i % 2 ? CREAM : YEL, { r: 0.12 });
  p.block(0, 4.2, z, 20, 0.9, 0.9, [RED, BLUE, MINT, VIO, RED, BLUE][row], { r: 0.2 });
  for (let i = 0; i < 5; i++) pDoors.push({ row, box: mk(-7.2 + i * 3.6, 0, z, 3.05, 4.2, 0.4) });
});
p.spin(-5, 0, -46.5, 4.2, 1.8, 2, 0, MINT).spin(5, 0, -46.5, 4.2, -1.8, 2, 0, MINT).check(-37.5, 0, 0, 18).check(-64, 0, 0, 18); const pFin = p.arrival(-90.5, 0, 0, 18);
p.draw(...giant('lamp', -22, -9, -10, 12), ...giant('books', 23, -9, -22, 12), ...giant('teddy', -24, -9, -42, 12), ...giant('clock', 23, -9, -55, 13), ...giant('robot', -23, -9, -74, 12), ...giant('cube', 22, -9, -88, 12));

// ═════════ 4. MARÉE MONTANTE : on grimpe autour d'un frigo, le lait monte ═════════
const m = new Course('maree'), N = 34, mRoute: [number, number][] = [], mLedges: Box[] = [], at = (k: number) => [Math.cos(k * 0.4) * 10.5, Math.sin(k * 0.4) * 10.5] as const;
m.deck(16, 6.5, 11, 12, 0, '#ffb45c');
for (let k = 1; k <= N; k++) {
  const [x, z] = at(k), y = k * 0.85, c = [RED, YEL, MINT, BLUE, PINK, VIO][k % 6]; mRoute.push([x, z]);
  if (k % 8 === 5) m.plat(x, y, z, 3.8, 3.8, 0, 0.7, 0, 3, k * 0.1, TOAST); else if (k > 8 && k % 8 === 1) m.plat(x, y, z, 3.8, 3.8, x * 0.13, 0, z * 0.13, 3.6, k * 0.1, TOAST); else m.block(x, y - 1, z, 3.9, 1, 3.9, c, { r: 0.25 }), mLedges.push(m.solids.at(-1)!);
}
m.block(0, -4, 0, 9, 33, 9, '#ff6b52', { r: 0.8 }).draw(box(0, 17, 4.6, 8.6, 0.2, 0.2, '#c9402c'), box(-3, 19, 4.7, 0.6, 5, 0.6, CREAM), box(-3, 9, 4.7, 0.6, 5, 0.6, CREAM), box(1.5, 22, 4.55, 2, 2.4, 0.1, YEL, { rz: 0.1 }), box(2, 12, 4.55, 2, 2, 0.1, '#9be0f5', { rz: -0.15 }));
{ const [x, z] = at(N), y = N * 0.85; m.block(x * 0.66, y - 1, z * 0.66, 3.9, 1, 3.9, CREAM, { r: 0.25 }); mRoute.push([x * 0.66, z * 0.66], [0, 0]); }
for (let i = 0; i < 6; i++) m.draw(sph(Math.cos(i) * 2.6, 29, Math.sin(i) * 2.6, 0.7, 0.5, 0.7, [RED, YEL, MINT][i % 3])); m.draw(cyl(0, 29, 0, 0.4, 6, 0.4, INK), cone(1.4, 33, 0, 2, 2.6, 0.3, RED, { rz: -Math.PI / 2 }));
m.draw(...giant('milk', -24, -10, -18, 13), ...giant('cereal', 24, -10, -20, 13), ...giant('mug', -26, -10, 12, 12), ...giant('pineapple', 27, -10, 14, 12));

// ═════════ 5. TOMBE-TARTINES ═════════
const g = new Course('tartines'), tiles: Box[] = []; for (const y of [14, 7, 0]) for (let i = 0; i < 49; i++) tiles.push(mk((i % 7 - 3) * 3.5, y - 0.7, (Math.floor(i / 7) - 3) * 3.5, 3.3, 0.7, 3.3));
g.draw(...giant('toaster', -27, -12, -16, 15), ...giant('milk', 26, -12, -18, 15), ...giant('mug', 27, -12, 12, 14), ...giant('cheese', -27, -12, 14, 14), ...giant('ketchup', 0, -12, -30, 15));

// ═════════ 6. BALAI FOU ═════════
const w = new Course('balai'); for (const [x, d] of [[24, 10], [19, 18], [10, 24]]) w.block(0, -1.2, 0, x, 1.2, d, '#fff', { hidden: true });
w.draw(cyl(0, -1.6, 0, 25, 1.6, 25, '#ffb0cf'), cyl(0, -0.04, 0, 21, 0.06, 21, CREAM), cyl(0, 0, 0, 14, 0.04, 14, '#ffb0cf')).block(0, 0, 0, 1.8, 4.2, 1.8, VIO, { r: 0.6 }).draw(sph(0, 4, 0, 2.4, 2.4, 2.4, YEL));
w.movers.push({ k: 'spin', x: 0, y: 0.2, z: 0, L: 12.4, w: 0.95, acc: 0.026, arms: 2, th: 0.34, phase: Math.PI / 2 + 0.6, c: RED });
w.draw(...giant('drum', -24, -11, -14, 14), ...giant('popcorn', 24, -11, -15, 14), ...giant('candy', 25, -11, 13, 13), ...giant('teddy', -25, -11, 13, 13), ...giant('ice', 0, -11, -29, 14));

// ═════════ 7. MURS À TROUS ═════════
const t = new Course('murs'); t.deck(8, -8, 0, 18, 0, '#a5d4ff'); for (const x of [-10.5, 10.5]) t.draw(box(x, -2, -14, 1.4, 1.4, 60, INK, { r: 0.3 }), ...[0, 1, 2, 3, 4, 5].map(i => sph(x, -0.8, -40 + i * 10, 1.2, 1.2, 1.2, [RED, YEL, MINT][i % 3])));
t.draw(torus(0, -8, -44, 26, 2, 26, VIO), ...giant('globe', -25, -11, -10, 14), ...giant('trophy', 25, -11, -10, 15), ...giant('pencils', -24, -11, 16, 13), ...giant('bag', 25, -11, 15, 13));

// ═════════ 8. RÉCRÉ INFERNALE ═════════
const c = new Course('recre');
c.deck(6, -10, 0, 16, 0, '#ffe09a'); for (const [x, q] of [[-5, RED], [0, BLUE], [5, MINT]] as const) { c.deck(-10, -32, x, 2.7, 0, q); for (let z = -11.5; z > -31; z -= 2) c.draw(box(x - 0.9, 0, z, 0.7, 0.04, 0.16, INK, { r: 0.01 })); } c.ham(0, 0, -17, 'x', 4, 0, VIO).ham(0, 0, -25, 'x', 3.6, 0.5, YEL);
c.deck(-32, -40, 0, 16, 0, '#ffe09a').check(-34, 0).stairs(-40, -62, 0, 15, 0, 6.4, ['#4aa8ff', '#fff6e3', '#ff6b52', '#fff6e3']); for (const [x, f] of [[-5, 0.1], [0, 0.6], [5, 0.35]]) c.movers.push({ k: 'ball', from: [x, 8, -64], to: [x, 1.3, -39], period: 4.4, phase: f, R: 1.25, c: x ? BLUE : PINK });
c.deck(-62, -80, 0, 12, 6.4, '#a5d4ff'); for (const [z, d, f] of [[-67, 1, 0], [-73, -1, 0.5]]) c.movers.push({ k: 'pist', box: mk(-d * 8.2, 6.4, z, 4, 2.6, 3.4), dx: d * 4.6, period: 3.2, phase: f, c: PINK }); c.check(-77, 6.4);
for (const [i, z] of [-83.5, -89.5, -95.5, -101.5].entries()) c.plat(0, 6.4, z, 5.4, 4, i % 2 ? -3.4 : 3.4, 0, 0, 4.6, i * 0.2, i % 2 ? YEL : '#fff6e3');
c.deck(-105, -113, 0, 14, 6.4, '#ffe09a').check(-107, 6.4).deck(-113, -140, 0, 14, 6.4, '#a5d4ff').spin(-2.5, 6.4, -118, 5, 1.8, 2, 0, YEL).spin(2.5, 6.4, -126, 5, -2, 2, 1, YEL).spin(-2.5, 6.4, -134, 5, 2.1, 2, 2, YEL).stairs(-140, -158, 0, 13, 6.4, 0, ['#ff6b52', '#fff6e3']).deck(-158, -172, 0, 16, 0, '#ffe09a'); const cFin = c.arrival(-163, 0);
c.draw(...giant('globe', -21, -9, -12, 13), ...giant('pencils', 21, -9, -26, 14), ...giant('bag', -21, -9, -48, 14), ...giant('trophy', 21, -9, -62, 14), ...giant('books', -20, -9, -84, 13), ...giant('lunch', 20, -9, -100, 14), ...giant('pencils', -20, -9, -124, 14), ...giant('apple', 20, -9, -140, 13), ...giant('clock', -20, -9, -160, 13));

// ═════════ 9. FÊTE FORAINE ═════════
const f = new Course('foire');
f.deck(6, -8, 0, 16, 0, '#ffb0cf'); for (const [z, y, q] of [[-12, 0.95, YEL], [-18, 2.4, MINT], [-24, 3.8, BLUE]] as const) f.block(0, y - 1.6, z, 9, 1.6, 5.5, q, { r: 0.5, bounce: true });
f.deck(-27.5, -37, 0, 14, 5.2, '#ffd874').check(-30, 5.2).deck(-37, -66, 0, 8, 5.2, '#ffb0cf'); for (const [i, z] of [-42, -48, -54, -60].entries()) f.ham(0, 5.2, z, 'x', 3.6 - i * 0.15, i * 0.27, [RED, YEL, BLUE, MINT][i]);
f.check(-63.5, 5.2, 0, 8); for (const [i, z] of [-72, -84, -96].entries()) { f.block(0, 3.6, z, 10.4, 1.6, 10.4, '#fff', { hidden: true }).draw(cyl(0, 3.6, z, 13.2, 1.58, 13.2, [RED, BLUE, VIO][i]), cyl(0, 5.17, z, 10.4, 0.04, 10.4, CREAM)); f.spin(0, 5.2, z, 5.2, i % 2 ? -1.35 : 1.25, 2, i, [YEL, PINK, MINT][i]); }
f.deck(-102.5, -110, 0, 14, 5.2, '#ffd874').check(-104.5, 5.2).deck(-110, -120, 0, 12, 5.2, '#8794ad', { belt: [2.6, 0] }).deck(-120, -130, 0, 12, 5.2, '#a5b0c6', { belt: [-2.6, 0] }).deck(-130, -138, 0, 12, 5.2, '#8794ad', { belt: [0, 3.2] });
for (const [i, z] of [-141.5, -147.5, -153.5].entries()) f.plat(i === 1 ? 2 : -2, 5.2, z, 6, 4, 0, 1.2, 0, 3.6, i * 0.3, [PINK, YEL, MINT][i]);
f.deck(-157, -171, 0, 16, 5.2, '#ffb0cf'); const fFin = f.arrival(-162, 5.2);
f.draw(...giant('popcorn', -20, -9, -10, 14), ...giant('candy', 20, -9, -22, 13), ...giant('drum', -20, -9, -42, 15), ...giant('ice', 20, -9, -58, 14), ...giant('burger', -21, -9, -78, 14), ...giant('teddy', 21, -9, -92, 14), ...giant('soda', -20, -9, -112, 14), ...giant('popcorn', 20, -9, -130, 14), ...giant('candy', -20, -9, -150, 14));

// ═════════ 10. USINE À POTIONS ═════════
const u = new Course('potions');
u.deck(6, -10, 0, 16, 8, '#c5b4f5').deck(-10, -34, -4.6, 4, 8, '#8794ad', { belt: [0, 3] }).deck(-10, -34, 0, 4, 8, '#d9cffa').deck(-10, -34, 4.6, 4, 8, '#6fcfc6', { belt: [0, -3] }).ham(4.6, 8, -17, 'x', 3.2, 0, '#7bea4f').ham(4.6, 8, -27, 'x', 2.9, 0.4, VIO).spin(0, 8, -22, 1.9, 2.2, 2, 0, PINK);
u.deck(-34, -42, 0, 15, 8, '#c5b4f5').check(-36, 8).stairs(-42, -62, 0, 11, 8, 0.8, ['#d8f6ff', '#b7f5d8'], { slip: true }).deck(-62, -68, 0, 13, 0.8, '#c5b4f5');
for (const [i, z] of [-71.5, -77.5, -83.5].entries()) u.plat(0, 0.8, z, 5, 4, i % 2 ? 3.2 : -3.2, 0, 0, 4.4, i * 0.3, '#7bea4f'); u.plat(0, 0.8, -92.5, 6, 6, 0, 0, 3, 6, 0, VIO);
u.deck(-100, -110, 0, 14, 0.8, '#c5b4f5').check(-102, 0.8).deck(-110, -138, 0, 11, 0.8, '#d8f6ff', { slip: true }); for (const [i, z] of [-114, -119, -124, -129, -134].entries()) u.movers.push({ k: 'pist', box: mk(i % 2 ? 7.8 : -7.8, 0.8, z, 4, 2.6, 3), dx: i % 2 ? -4.4 : 4.4, period: 3.3, phase: i * 0.3, c: ['#7bea4f', PINK, '#4fe0f0'][i % 3] });
u.deck(-138, -146, 0, 14, 0.8, '#c5b4f5').check(-140, 0.8).stairs(-146, -160, 0, 13, 0.8, 5.2, ['#d9cffa', '#b7a6ee']).deck(-160, -188, 0, 13, 5.2, '#d9cffa').spin(-2.4, 5.2, -166, 5, 2, 2, 0, '#7bea4f').spin(2.4, 5.2, -174, 5, -2.2, 2, 1, '#7bea4f'); const uFin = u.arrival(-179, 5.2);
u.draw(...giant('flask', -20, -9, -14, 15), ...giant('brain', 21, -9, -28, 14), ...giant('barrel', -20, -9, -50, 14), ...giant('mutant', 20, -9, -66, 14), ...giant('scope', -20, -9, -88, 15), ...giant('flask', 20, -9, -104, 15), ...giant('brain', -20, -9, -126, 14), ...giant('robot', 20, -9, -146, 14), ...giant('barrel', -20, -9, -168, 14));

// ═════════ 11. RUÉE AU POTAGER ═════════
const v = new Course('potager'), GR = '#8fd45a', EARTH = '#b98050';
v.deck(6, -10, 0, 17, 0, GR).stairs(-10, -36, 0, 16, 0, 8, [GR, '#7fc74d']); for (const [x, q] of [[-5.3, 0], [0, 0.33], [5.3, 0.66]]) v.movers.push({ k: 'ball', from: [x, 9.6, -39], to: [x, 1.4, -9], period: 4.8, phase: q, R: 1.4, c: '#f58426' });
v.deck(-36, -46, 0, 16, 8, EARTH).check(-41, 8).stairs(-46, -64, 0, 14, 8, 2, [GR, '#7fc74d']);
for (const [i, [x, z]] of ([[-3, -67.5], [1.5, -72], [-2.5, -76.5], [2.5, -81], [-1, -85.5]] as const).entries()) if (i % 2) v.plat(x, 2, z, 3.6, 3.4, 0, 0.6, 0, 3, i * 0.2, '#5fb548'); else v.block(x, 1, z, 3.6, 1, 3.4, '#5fb548', { r: 0.45 }).draw(sph(x + 0.9, 1.95, z + 0.6, 0.8, 0.4, 0.8, PINK));
v.deck(-89, -96, 0, 14, 2, GR).check(-91, 2); for (const [i, [x, z]] of ([[0, -99.5], [-2.5, -105], [2, -110.5]] as const).entries()) v.block(x, -3, z, 1.6, 4.4, 1.6, CREAM, { r: 0.6 }).block(x, 1.4, z, 5, 0.8, 4.4, i % 2 ? VIO : RED, { r: 0.38, bounce: true }).draw(sph(x + 1.2, 2.06, z + 0.8, 1, 0.24, 1, '#fff'), sph(x - 1.2, 2.06, z - 0.6, 0.8, 0.24, 0.8, '#fff'));
v.deck(-114, -120, 0, 12, 2, GR).deck(-120, -142, -2.6, 2.6, 2, EARTH).deck(-120, -142, 2.6, 2.6, 2, EARTH).ham(0, 2, -126, 'x', 3.8, 0, '#78c956').ham(0, 2, -135, 'x', 3.4, 0.5, RED).deck(-142, -150, 0, 14, 2, GR).check(-144, 2);
v.deck(-150, -172, 0, 12, 2, EARTH).spin(-2.5, 2, -155, 4.8, -2, 2, 0, '#5fb548').spin(2.5, 2, -163, 4.8, 2.2, 2, 1, '#5fb548').deck(-172, -186, 0, 16, 2, GR); const vFin = v.arrival(-177, 2);
v.draw(...giant('carrot', -20, -9, -12, 14), ...giant('corn', 21, -9, -26, 15), ...giant('pumpkin', -22, -9, -44, 15), ...giant('gnome', 20, -9, -62, 13), ...giant('can', -20, -9, -80, 14), ...giant('mushroom', 20, -9, -98, 15), ...giant('hen', -20, -9, -118, 14), ...giant('corn', 20, -9, -136, 15), ...giant('flower', -20, -9, -156, 14), ...giant('carrot', 20, -9, -172, 14));

// ═════════ 12. CAUCHEMAR EN PYJAMA ═════════
const n = new Course('pyjama'), NI = '#7f8fe8', PU = '#b48bff';
n.deck(6, -9, 0, 16, 6, NI).deck(-9, -28, 0, 12, 6, CREAM, { bounce: true }).draw(box(0, 5.9, -24, 12.3, 0.3, 8, PU, { r: 0.12 })); for (const [i, z] of [-14, -21].entries()) n.movers.push({ k: 'pist', box: mk(i ? 8.2 : -8.2, 6, z, 4, 2.4, 3.4), dx: i ? -4.6 : 4.6, period: 3.4, phase: i * 0.5, c: PINK });
for (const [i, z] of [-36, -50].entries()) { n.block(0, 4.6, z, 10.4, 1.4, 10.4, '#fff', { hidden: true }).draw(cyl(0, 4.6, z, 13.4, 1.38, 13.4, i ? PU : NI), cyl(0, 5.97, z, 11.4, 0.04, 11.4, CREAM), ...Array.from({ length: 12 }, (_, k) => box(Math.cos(k * 0.5236) * 4.9, 6, z + Math.sin(k * 0.5236) * 4.9, 0.6, 0.04, 0.6, INK, { r: 0.01 }))); n.spin(0, 6, z, 5.6, i ? -1.6 : 1.3, 2, i, INK); }
n.deck(-57.5, -65, 0, 14, 6, NI).check(-59.5, 6); for (const [i, z] of [-68.5, -74.5, -80.5].entries()) n.plat(0, 6, z, 7, 4, i % 2 ? -4.5 : 4.5, 0, 0, 5, i * 0.25, [RED, BLUE, YEL][i]);
n.deck(-84, -91, 0, 14, 6, NI).check(-86, 6); for (const [i, x] of [0, 2.4, -0.4, -2.6, 0].entries()) n.block(x, 6 + i * 1.25 - 1.4 + 1.25, -93.6 - i * 4.4, 4.2, 1.4, 4, [RED, YEL, MINT, BLUE, PINK][i], { r: 0.25 });
n.deck(-114, -121, 0, 13, 12.2, NI).check(-116, 12.2).stairs(-121, -145, 0, 10, 12.2, 3.8, [PU, CREAM], { slip: true }).deck(-145, -152, 0, 13, 3.8, NI).check(-147, 3.8).deck(-152, -174, 0, 3.2, 3.8, CREAM).ham(0, 3.8, -158, 'x', 3.4, 0, YEL).ham(0, 3.8, -167, 'x', 3, 0.4, RED).deck(-174, -188, 0, 16, 3.8, NI); const nFin = n.arrival(-179, 3.8);
n.draw(...giant('clock', -21, -9, -14, 15), ...giant('teddy', 21, -9, -30, 15), ...giant('lamp', -21, -9, -52, 14), ...giant('robot', 21, -9, -70, 14), ...giant('cushion', -22, -9, -90, 15), ...giant('cube', 21, -9, -106, 15), ...giant('teddy', -21, -9, -128, 15), ...giant('gift', 21, -9, -146, 14), ...giant('clock', -21, -9, -168, 14), ...Array.from({ length: 40 }, (_, i) => sph(((i * 53) % 120) - 60, 22 + ((i * 17) % 26), 10 - ((i * 37) % 210), 0.7, 0.7, 0.7, '#fff3b0')));

const base = { movers: [] as Mover[], doors: [] as Level['doors'], real: [] as number[], tiles: [] as Box[], checkpoints: [] as Level['checkpoints'], finish: null as Box | null, route: [] as [number, number][], sky: KITCHEN };
export const LEVELS: Level[] = [
  { ...base, id: 'petitdej', name: 'Petit-déj catastrophe', tagline: 'Rouleaux à pâtisserie, tartines volantes et oranges en colère.', kind: 'race', time: 150, solids: a.solids, visuals: a.visuals, movers: a.movers, checkpoints: a.checkpoints, finish: aFin, start: grid(0, 0), killY: -7, route: [[0, -10], [0, -41], [-4, -46], [-4, -52], [-4, -58], [-4, -64], [-4.5, -70], [-4.5, -94], [0, -98], [2.5, -103], [2.5, -128], [0, -138]], pool: '#fffdf4', view: { from: [16, 20, 12], to: [0, 0, -40] } },
  { ...base, id: 'bain', name: 'Glissade mousseuse', tagline: 'Sol savonneux, pistons et éponges à ressort.', kind: 'race', time: 170, solids: s.solids, visuals: s.visuals, movers: s.movers, checkpoints: s.checkpoints, finish: sFin, start: grid(0, 10), killY: 0 - 6, route: [[0, -10], [0, -37], [-3, -42], [0, -48], [-3, -54], [0, -60], [0, -67], [3.6, -72], [0, -77], [3.6, -83], [0, -90], [0, -113], [-2, -123.5], [2, -129], [-2, -134.5], [2, -140], [0, -152]], sky: { top: '#58c6ee', bottom: '#dff8f4', fog: '#dff4f4', sun: '#fffaf0', ground: '#a9dbe0' }, pool: '#6fd3ff', view: { from: [17, 28, 10], to: [0, 8, -40] } },
  { ...base, id: 'portes', name: 'Portes piégées', tagline: 'Certaines s’ouvrent. Les autres font mal au nez.', kind: 'race', time: 120, solids: p.solids, visuals: p.visuals, movers: p.movers, doors: pDoors, real: [3, 2, 2, 2, 1, 2], checkpoints: p.checkpoints, finish: pFin, start: grid(1, 0, 8), killY: -7, route: [], sky: { top: '#8a8cf5', bottom: '#ffd9e8', fog: '#f0dfee', sun: '#fff0dc', ground: '#d9a9c9' }, pool: '#ffb3d4', view: { from: [15, 17, 14], to: [0, 1, -30] } },
  { ...base, id: 'maree', name: 'Marée montante', tagline: 'Le lait déborde. Grimpe, et vite.', kind: 'race', time: 120, solids: m.solids, visuals: m.visuals, movers: m.movers, finish: mk(0, 28.5, 0, 9, 8, 9), start: i => [8 + (i % 4) * 1.6, 0, 14.6 - Math.floor(i / 4) * 2], killY: -8, rise: { y: -4, speed: 0.42, delay: 6, max: 22 }, ledges: mLedges, route: mRoute, pool: '#ffffff', view: { from: [26, 14, 30], to: [0, 12, 0] } },
  { ...base, id: 'recre', name: 'Récré infernale', tagline: 'Règles géantes, billes folles et gommes boxeuses.', kind: 'race', time: 180, solids: c.solids, visuals: c.visuals, movers: c.movers, checkpoints: c.checkpoints, finish: cFin, start: grid(0, 0), killY: -7, route: [[-5, -9], [-5, -32], [0, -36], [2.5, -41], [2.5, -62], [0, -80], [0, -83.5], [0, -89.5], [0, -95.5], [0, -101.5], [0, -106], [4.6, -113], [4.6, -120], [-4.6, -124], [-4.6, -128], [4.6, -132], [4.6, -138], [0, -142], [0, -167]], sky: { top: '#5ab8f7', bottom: '#fff1cf', fog: '#e2ecef', sun: '#fff2d0', ground: '#e0b48c' }, pool: '#ffd874', view: { from: [17, 18, 10], to: [0, 2, -40] } },
  { ...base, id: 'foire', name: 'Fête foraine', tagline: 'Trampolines, manèges et marteaux. Gardez votre barbe à papa.', kind: 'race', time: 180, solids: f.solids, visuals: f.visuals, movers: f.movers, checkpoints: f.checkpoints, finish: fFin, start: grid(0, 0), killY: -7, route: [[0, -8], [0, -12], [0, -18], [0, -24], [0, -31], [0, -66], [3, -69], [3, -75], [3, -81], [3, -87], [3, -93], [3, -99], [0, -104], [0, -137], [-2, -141.5], [2, -147.5], [-2, -153.5], [0, -166]], sky: { top: '#7a8cf5', bottom: '#ffd2b8', fog: '#f4dfe4', sun: '#ffe6bf', ground: '#e7b69c' }, pool: '#8fe3dd', view: { from: [17, 20, 10], to: [0, 3, -40] } },
  { ...base, id: 'potions', name: 'Usine à potions', tagline: 'Trois tapis, un bon choix, beaucoup de regrets.', kind: 'race', time: 190, solids: u.solids, visuals: u.visuals, movers: u.movers, checkpoints: u.checkpoints, finish: uFin, start: grid(0, 8), killY: -7, route: [[4.6, -9], [4.6, -34], [0, -37], [0, -67], [0, -71.5], [0, -77.5], [0, -83.5], [0, -92.5], [0, -104], [0, -146], [0, -160], [4.6, -162], [4.6, -168], [-4.6, -172], [-4.6, -177], [0, -184]], sky: { top: '#5a4fb0', bottom: '#d7b0f0', fog: '#cdb9ea', sun: '#fff0ff', ground: '#a99bd0' }, pool: '#7bea4f', view: { from: [18, 26, 10], to: [0, 5, -40] } },
  { ...base, id: 'potager', name: 'Ruée au potager', tagline: 'Des citrouilles en haut, toi en bas. Bon courage.', kind: 'race', time: 190, solids: v.solids, visuals: v.visuals, movers: v.movers, checkpoints: v.checkpoints, finish: vFin, start: grid(0, 0), killY: -7, route: [[2.7, -10], [2.7, -36], [0, -42], [0, -63], [-3, -67.5], [1.5, -72], [-2.5, -76.5], [2.5, -81], [-1, -85.5], [0, -92], [0, -95], [0, -99.5], [-2.5, -105], [2, -110.5], [0, -116], [-2.6, -119.5], [-2.6, -142], [4.4, -149], [4.4, -157], [-4.4, -161], [-4.4, -168], [0, -182]], sky: { top: '#4fb3f2', bottom: '#fff0c9', fog: '#e8eede', sun: '#fff0cc', ground: '#d8c07a' }, pool: '#6fd3ff', view: { from: [18, 20, 10], to: [0, 4, -40] } },
  { ...base, id: 'pyjama', name: 'Cauchemar en pyjama', tagline: 'Matelas à ressort, horloges folles et train fantôme.', kind: 'race', time: 190, solids: n.solids, visuals: n.visuals, movers: n.movers, checkpoints: n.checkpoints, finish: nFin, start: grid(0, 6), killY: -7, route: [[0, -9], [0, -28], [3.4, -33], [3.4, -39], [3.4, -47], [3.4, -53], [0, -60], [0, -68.5], [0, -74.5], [0, -80.5], [0, -87], [0, -93.6], [2.4, -98], [-0.4, -102.4], [-2.6, -106.8], [0, -111.2], [0, -117], [0, -150], [0, -174], [0, -184]], sky: { top: '#2d2a78', bottom: '#b08be0', fog: '#9a8ad0', sun: '#e8e4ff', ground: '#8f86c8' }, pool: '#4a46a8', view: { from: [18, 22, 10], to: [0, 4, -40] } },
  { ...base, id: 'tartines', name: 'Tombe-tartines', tagline: 'Chaque tartine tient une demi-seconde. Ne t’arrête pas.', kind: 'last', time: 100, solids: [], visuals: g.visuals, tiles, start: i => [((i * 3) % 7 - 3) * 3.5, 14, ((i * 2 + Math.floor(i / 7)) % 7 - 3) * 3.5], killY: -8, pool: '#e2574a', view: { from: [20, 26, 24], to: [0, 6, 0] } },
  { ...base, id: 'balai', name: 'Balai fou', tagline: 'Saute par-dessus la barre. Elle accélère, et tes amis poussent.', kind: 'last', time: 90, solids: w.solids, visuals: w.visuals, movers: w.movers, start: i => { const q = Math.PI / 2 + 1.35 + Math.floor(i / 2) * 0.42 + (i % 2) * Math.PI; return [Math.cos(q) * 8, 0, Math.sin(q) * 8]; }, killY: -8, sky: { top: '#7a8cf5', bottom: '#ffd2b8', fog: '#f4dfe4', sun: '#ffe6bf', ground: '#e7b69c' }, pool: '#b48bff', view: { from: [14, 14, 22], to: [0, 0, 0] } },
  { ...base, id: 'murs', name: 'Murs à trous', tagline: 'Trouve le trou avant que le mur ne te trouve.', kind: 'last', time: 95, solids: t.solids, visuals: t.visuals, walls: { x0: -9, x1: 9, z0: -46, z1: 16, speed: 7 }, start: i => [(i % 6 - 2.5) * 2.4, 0, 1 + Math.floor(i / 6) * 2.4], killY: -8, sky: { top: '#5ab8f7', bottom: '#fff1cf', fog: '#e2ecef', sun: '#fff2d0', ground: '#e0b48c' }, pool: '#5fd0b0', view: { from: [14, 12, 22], to: [0, 2, -10] } },
];
export const levelById = (id: string) => LEVELS.find(l => l.id === id) ?? LEVELS[0];
