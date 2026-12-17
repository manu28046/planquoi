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
const m = new Course('maree'), N = 34, mRoute: [number, number][] = [], at = (k: number) => [Math.cos(k * 0.4) * 10.5, Math.sin(k * 0.4) * 10.5] as const;
m.deck(16, 6.5, 11, 12, 0, '#ffb45c');
for (let k = 1; k <= N; k++) {
  const [x, z] = at(k), y = k * 0.85, c = [RED, YEL, MINT, BLUE, PINK, VIO][k % 6]; mRoute.push([x, z]);
  if (k % 8 === 5) m.plat(x, y, z, 3.8, 3.8, 0, 0.7, 0, 3, k * 0.1, TOAST); else if (k > 8 && k % 8 === 1) m.plat(x, y, z, 3.8, 3.8, x * 0.13, 0, z * 0.13, 3.6, k * 0.1, TOAST); else m.block(x, y - 1, z, 3.9, 1, 3.9, c, { r: 0.25 });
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
w.movers.push({ k: 'spin', x: 0, y: 0.2, z: 0, L: 12.4, w: 0.95, acc: 0.026, arms: 2, th: 0.34, phase: Math.PI / 2 + 0.6, c: RED }, { k: 'spin', x: 0, y: 1.75, z: 0, L: 12.4, w: -0.55, acc: -0.018, arms: 2, th: 0.34, phase: 0, c: BLUE });
w.draw(...giant('drum', -24, -11, -14, 14), ...giant('popcorn', 24, -11, -15, 14), ...giant('candy', 25, -11, 13, 13), ...giant('teddy', -25, -11, 13, 13), ...giant('ice', 0, -11, -29, 14));

// ═════════ 7. MURS À TROUS ═════════
const t = new Course('murs'); t.deck(8, -8, 0, 18, 0, '#a5d4ff'); for (const x of [-10.5, 10.5]) t.draw(box(x, -2, -14, 1.4, 1.4, 60, INK, { r: 0.3 }), ...[0, 1, 2, 3, 4, 5].map(i => sph(x, -0.8, -40 + i * 10, 1.2, 1.2, 1.2, [RED, YEL, MINT][i % 3])));
t.draw(torus(0, -8, -44, 26, 2, 26, VIO), ...giant('globe', -25, -11, -10, 14), ...giant('trophy', 25, -11, -10, 15), ...giant('pencils', -24, -11, 16, 13), ...giant('bag', 25, -11, 15, 13));

const base = { movers: [] as Mover[], doors: [] as Level['doors'], real: [] as number[], tiles: [] as Box[], checkpoints: [] as Level['checkpoints'], finish: null as Box | null, route: [] as [number, number][], sky: KITCHEN };
export const LEVELS: Level[] = [
  { ...base, id: 'petitdej', name: 'Petit-déj catastrophe', tagline: 'Rouleaux à pâtisserie, tartines volantes et oranges en colère.', kind: 'race', time: 150, solids: a.solids, visuals: a.visuals, movers: a.movers, checkpoints: a.checkpoints, finish: aFin, start: grid(0, 0), killY: -7, route: [[0, -10], [0, -41], [-4, -46], [-4, -52], [-4, -58], [-4, -64], [-4.5, -70], [-4.5, -94], [0, -98], [2.5, -103], [2.5, -128], [0, -138]], pool: '#fffdf4', view: { from: [16, 20, 12], to: [0, 0, -40] } },
  { ...base, id: 'bain', name: 'Glissade mousseuse', tagline: 'Sol savonneux, pistons et éponges à ressort.', kind: 'race', time: 170, solids: s.solids, visuals: s.visuals, movers: s.movers, checkpoints: s.checkpoints, finish: sFin, start: grid(0, 10), killY: 0 - 6, route: [[0, -10], [0, -37], [-3, -42], [0, -48], [-3, -54], [0, -60], [0, -67], [3.6, -72], [0, -77], [3.6, -83], [0, -90], [0, -113], [-2, -123.5], [2, -129], [-2, -134.5], [2, -140], [0, -152]], sky: { top: '#58c6ee', bottom: '#dff8f4', fog: '#dff4f4', sun: '#fffaf0', ground: '#a9dbe0' }, pool: '#6fd3ff', view: { from: [17, 28, 10], to: [0, 8, -40] } },
  { ...base, id: 'portes', name: 'Portes piégées', tagline: 'Certaines s’ouvrent. Les autres font mal au nez.', kind: 'race', time: 120, solids: p.solids, visuals: p.visuals, movers: p.movers, doors: pDoors, real: [3, 2, 2, 2, 1, 2], checkpoints: p.checkpoints, finish: pFin, start: grid(1, 0, 8), killY: -7, route: [], sky: { top: '#8a8cf5', bottom: '#ffd9e8', fog: '#f0dfee', sun: '#fff0dc', ground: '#d9a9c9' }, pool: '#ffb3d4', view: { from: [15, 17, 14], to: [0, 1, -30] } },
  { ...base, id: 'maree', name: 'Marée montante', tagline: 'Le lait déborde. Grimpe, et vite.', kind: 'race', time: 110, solids: m.solids, visuals: m.visuals, movers: m.movers, finish: mk(0, 28.5, 0, 9, 8, 9), start: i => [8 + (i % 4) * 1.6, 0, 14.6 - Math.floor(i / 4) * 2], killY: -8, rise: { y: -4, speed: 0.46, delay: 5 }, route: mRoute, pool: '#ffffff', view: { from: [26, 14, 30], to: [0, 12, 0] } },
  { ...base, id: 'tartines', name: 'Tombe-tartines', tagline: 'Chaque tartine tient une demi-seconde. Ne t’arrête pas.', kind: 'last', time: 100, solids: [], visuals: g.visuals, tiles, start: i => [((i * 3) % 7 - 3) * 3.5, 14, ((i * 2 + Math.floor(i / 7)) % 7 - 3) * 3.5], killY: -8, pool: '#e2574a', view: { from: [20, 26, 24], to: [0, 6, 0] } },
  { ...base, id: 'balai', name: 'Balai fou', tagline: 'Saute par-dessus le rouge, reste sous le bleu.', kind: 'last', time: 90, solids: w.solids, visuals: w.visuals, movers: w.movers, start: i => { const q = Math.PI / 2 + 1.35 + Math.floor(i / 2) * 0.42 + (i % 2) * Math.PI; return [Math.cos(q) * 8, 0, Math.sin(q) * 8]; }, killY: -8, sky: { top: '#7a8cf5', bottom: '#ffd2b8', fog: '#f4dfe4', sun: '#ffe6bf', ground: '#e7b69c' }, pool: '#b48bff', view: { from: [14, 14, 22], to: [0, 0, 0] } },
  { ...base, id: 'murs', name: 'Murs à trous', tagline: 'Trouve le trou avant que le mur ne te trouve.', kind: 'last', time: 95, solids: t.solids, visuals: t.visuals, walls: { x0: -9, x1: 9, z0: -46, z1: 16, speed: 7 }, start: i => [(i % 6 - 2.5) * 2.4, 0, 1 + Math.floor(i / 6) * 2.4], killY: -8, sky: { top: '#5ab8f7', bottom: '#fff1cf', fog: '#e2ecef', sun: '#fff2d0', ground: '#e0b48c' }, pool: '#5fd0b0', view: { from: [14, 12, 22], to: [0, 2, -10] } },
];
export const levelById = (id: string) => LEVELS.find(l => l.id === id) ?? LEVELS[0];
