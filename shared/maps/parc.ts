// PARC D'ATTRACTIONS — carrousel au centre, montagnes russes à l'est, chapiteau à l'ouest, stands au sud, château gonflable au nord.
import { box, cone, cyl, sph, torus } from '../prims.ts';
import { Builder } from './builder.ts';
import type { MapDef, Zone } from './types.ts';

const b = new Builder('parc'), INK = '#2c3350', CREAM = '#fff6e3', RED = '#ff5a3c', YEL = '#ffc531', BLUE = '#4aa8ff', PINK = '#ff8fc0', VIO = '#8f6be8', MINT = '#3ecfa4', WOOD = '#c98249';
const zones: Zone[] = [], SNACK = ['popcorn', 'candy', 'ice', 'burger', 'soda'], TOY = ['teddy', 'duck', 'ball', 'drum', 'gift'];
b.fence(-36, -30, 36, 30);
for (let i = 0; i < 37; i++) for (const z of [-30, 30]) b.draw(box(-36 + i * 2, 0, z, 1.7, 4.4 + (i % 2) * 0.6, 0.35, i % 2 ? RED : CREAM, { r: 0.2 })); for (let i = 0; i < 30; i++) for (const x of [-36, 36]) b.draw(box(x, 0, -29 + i * 2, 0.35, 4.4 + (i % 2) * 0.6, 1.7, i % 2 ? RED : CREAM, { r: 0.2 }));
// ───── Carrousel ─────
b.block(0, 0, 0, 13, 0.9, 13, PINK, { r: 0.4 }).draw(cyl(0, 0.88, 0, 12, 0.1, 12, CREAM)).block(0, 0.9, 0, 2.4, 8, 2.4, YEL, { r: 0.5 }).draw(cyl(0, 8.6, 0, 13.6, 0.8, 13.6, RED), cone(0, 9.4, 0, 14, 3.6, 14, PINK), sph(0, 12.6, 0, 1.2, 1.2, 1.2, YEL));
[[4.2, 0], [-4.2, 0], [0, 4.2], [0, -4.2]].forEach(([x, z], i) => { const c = [BLUE, MINT, VIO, RED][i], a = x ? 0 : Math.PI / 2; b.block(x, 1.7, z, 2.2, 1.2, 2.2, c, { hidden: true }).draw(sph(x, 1.7, z, x ? 1.2 : 2.6, 1.2, x ? 2.6 : 1.2, c), sph(x + (x ? 0 : 1.2), 2.5, z + (x ? 1.2 : 0), 0.9, 1.1, 0.9, c), cyl(x, 0.9, z, 0.18, 7.8, 0.18, YEL), box(x, 2.7, z, 0.9, 0.3, 0.9, CREAM, { ry: a })); });
zones.push({ name: 'carrousel', x0: -6, x1: 6, z0: -6, z1: 6, y: 0.9, n: 6, types: [...TOY, 'candy'] });
// ───── Montagnes russes : une vraie butte à escalader ─────
const rail = [[18, 12, 1.5], [21.5, 12, 3], [25, 12, 4.5], [28.5, 12, 6], [31.6, 12, 7.5], [31.6, 8.5, 7.5], [31.6, 5, 7.5], [31.6, 1.5, 7.5], [31.6, -2, 6], [31.6, -5.5, 4.5], [28.2, -5.5, 3], [24.8, -5.5, 1.5]];
rail.forEach(([x, z, y], i) => { b.block(x, y - 0.4, z, 3.6, 0.4, 3.6, i % 2 ? RED : YEL, { r: 0.12 }); if (y > 1.6) b.block(x, 0, z, 0.6, y - 0.4, 0.6, BLUE); });
b.block(31.6, 7.5, 6.8, 2.6, 0.5, 5, VIO, { r: 0.2 }).block(31.6, 8, 9.1, 2.6, 1.2, 0.4, VIO, { r: 0.15 }).draw(sph(31.6, 7.3, 4.6, 2.6, 1.8, 2, VIO), sph(30.9, 8, 3.9, 0.7, 0.8, 0.4, CREAM), sph(32.3, 8, 3.9, 0.7, 0.8, 0.4, CREAM));
zones.push({ name: 'wagon', x0: 30.5, x1: 32.7, z0: 5, z1: 8.6, y: 8, n: 1, types: TOY }, { name: 'sous les rails', x0: 19, x1: 34.5, z0: -3, z1: 10, y: 0, n: 7, types: ['cone', 'barrel', 'popcorn', 'drum', 'flower'] });
// ───── Chapiteau ─────
for (const [ax, at, f, t, g] of [['x', -9, -34, -17, -25], ['x', 8, -34, -17, -25], ['z', -17, -9, 8, -0.5], ['z', -34, -9, 8, null]] as const) b.wall(ax, at, f, t, 7, RED, YEL, g === null ? [] : [{ at: g, w: 5, h: 5.5 }], CREAM);
for (let i = 0; i < 5; i++) b.draw(box(-32.5 + i * 3.6, 0.7, -9.45, 1.4, 6.3, 0.14, CREAM, { r: 0.02 }), box(-32.5 + i * 3.6, 0.7, 8.45, 1.4, 6.3, 0.14, CREAM, { r: 0.02 }));
for (const [x, z] of [[-34, -9], [-17, -9], [-34, 8], [-17, 8]]) b.draw(cyl(x, 0, z, 1, 10, 1, YEL), cone(x, 10, z, 1.6, 1.8, 1.6, BLUE));
[1.2, 2.4, 3.6].forEach((y, i) => b.block(-29.2 - i * 1.6, 0, -0.5, 1.6, y, 12, [BLUE, VIO, BLUE][i], { r: 0.08 })); b.draw(torus(-23, -2.95, -0.5, 6.4, 0.5, 6.4, CREAM, { rx: Math.PI / 2 }));
zones.push({ name: 'gradins', x0: -33.1, x1: -31.7, z0: -6, z1: 5, y: 3.6, n: 3, types: TOY }, { name: 'piste', x0: -28, x1: -18.5, z0: -6, z1: 5, y: 0, n: 5, types: ['drum', 'ball', 'duck', 'cone', 'teddy'] });
// ───── Stands ─────
[[-12, RED], [0, BLUE], [12, MINT]].forEach(([x, c], i) => { const X = x as number, C = c as string;
  b.block(X, 0, 20, 8, 2.9, 1.6, C, { r: 0.15 }).block(X, 2.9, 20, 8.4, 0.3, 2.2, CREAM).block(X, 0, 26.4, 8, 6.5, 0.5, C).block(X, 0, 25, 7, 1.6, 2, WOOD).block(X + 5, 0, 19.6, 1.8, 1.6, 2, YEL, { r: 0.2 });
  for (const s of [-1, 1]) b.block(X + s * 3.9, 0, 23, 0.4, 7.6, 0.4, CREAM); b.draw(...[0, 1, 2, 3, 4].map(k => box(X - 3.4 + k * 1.7, 7.2, 22.6, 1.7, 0.3, 8, k % 2 ? CREAM : C, { r: 0.05, rx: 0.12 })));
  zones.push({ name: 'comptoir ' + i, x0: X - 3.8, x1: X + 3.8, z0: 19, z1: 21, y: 3.2, n: 4, types: i === 1 ? TOY : SNACK }, { name: 'arrière stand ' + i, x0: X - 3.2, x1: X + 3.2, z0: 24.1, z1: 25.9, y: 1.6, n: 2, types: i === 1 ? TOY : SNACK }); });
// ───── Château gonflable ─────
b.block(0, 0, -21, 14, 1.3, 11, YEL, { r: 0.5, bounce: true }).block(0, 1.3, -26, 14, 4.5, 1, PINK, { r: 0.45 }).block(-6.5, 1.3, -21, 1, 3, 9, VIO, { r: 0.45 }).block(6.5, 1.3, -21, 1, 3, 9, VIO, { r: 0.45 }); for (const x of [-6.4, 6.4]) b.block(x, 0, -26, 2.4, 8, 2.4, BLUE, { r: 0.7 }).draw(cone(x, 8, -26, 3, 2.8, 3, RED));
zones.push({ name: 'château gonflable', x0: -5.6, x1: 5.6, z0: -25, z1: -16.4, y: 1.3, n: 4, types: TOY });
// ───── Grande roue (décor) et cabines posées au sol ─────
b.block(24, 0, -22, 7, 1.6, 4, '#5c6b8a').draw(torus(24, 2, -23.4, 18, 0.7, 18, PINK), torus(24, 4, -23.4, 14, 0.35, 14, CREAM), ...[0, 1, 2, 3].map(i => box(24, 10.8, -23.4, 17, 0.35, 0.35, CREAM, { rz: i * 0.785 })), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => sph(24 + Math.cos(i * 0.785) * 8.7, 10 + Math.sin(i * 0.785) * 8.7, -22.6, 2, 2, 1.8, [RED, YEL, BLUE, MINT][i % 4])), box(20, 0, -24, 0.7, 11.5, 0.7, BLUE, { rz: -0.36 }), box(28, 0, -24, 0.7, 11.5, 0.7, BLUE, { rz: 0.36 }));
zones.push({ name: 'quai grande roue', x0: 21, x1: 27, z0: -23.4, z1: -20.4, y: 1.6, n: 3, types: [...TOY, 'popcorn'] });
// ───── Palais hanté : petit labyrinthe ─────
for (const [x, z, w, d] of [[-25, -14.6, 14, 0.8], [-31.6, -21, 0.8, 12], [-18.4, -23.4, 0.8, 8], [-26.5, -18.6, 7, 0.8], [-22.6, -22.4, 0.8, 7], [-27.4, -24.4, 0.8, 6.6], [-25, -27.6, 14, 0.8]]) b.block(x, 0, z, w, 5, d, VIO, { r: 0.2 }).draw(box(x, 5, z, w + 0.3, 0.5, d + 0.3, INK, { r: 0.1 }));
for (const [x, z] of [[-31.6, -14.6], [-18.4, -27.6], [-18.4, -14.6]]) b.draw(cyl(x, 0, z, 1.8, 7, 1.8, INK), cone(x, 7, z, 2.6, 2.6, 2.6, VIO)); b.block(-18.4, 0, -14.6, 1.6, 7, 1.6, INK, { hidden: true });
zones.push({ name: 'palais hanté', x0: -31, x1: -19, z0: -27, z1: -15.2, y: 0, n: 6, types: ['pumpkin', 'mushroom', 'lamp', 'clock', 'teddy'] });
// ───── Bassin aux canards ─────
for (const [x, z, w, d] of [[-26, 14, 10, 0.9], [-26, 22.2, 10, 0.9], [-30.6, 18.1, 0.9, 7.4], [-21.4, 18.1, 0.9, 7.4]]) b.block(x, 0, z, w, 1.2, d, BLUE, { r: 0.35 }); b.draw(box(-26, 0.02, 18.1, 8.6, 0.4, 7.6, '#7adfff', { r: 0.1 })); zones.push({ name: 'pêche aux canards', x0: -30, x1: -22, z0: 14.6, z1: 21.6, y: 0, n: 6, types: ['duck', 'duck', 'duck', 'ball'] });
// guirlandes de lampions
b.draw(...Array.from({ length: 22 }, (_, i) => sph(-32 + i * 3, 9 + Math.abs((i % 6) - 3) * 0.5, 15.5, 0.8, 0.8, 0.8, [YEL, RED, MINT, PINK][i % 4])));

// ───────── Meubles dans lesquels on peut se transformer ─────────
b.item('Carrousel', 'un', -7, 7, -7, 7).item('Wagon', 'un', 30, 33.2, 3.5, 9.5, 7.25, 9).item('Montagnes russes', 'des', 16, 33.6, -7.5, 14).item('Gradins', 'des', -33.4, -28.3, -7, 6);
for (const x of [-12, 0, 12]) b.item('Stand', 'un', x - 4.5, x + 4.5, 18.4, 27).item('Marchepied', 'un', x + 4.55, x + 5.6, 18.4, 20.8);
b.item('Château gonflable', 'un', -8, 8, -27.6, -15.2).item('Grande roue', 'une', 14, 34, -25, -19.5).item('Palais hanté', 'un', -33, -17.3, -29, -13.6).item('Bassin aux canards', 'un', -31.6, -20.4, 13, 23.2);

export const parc: MapDef = {
  id: 'parc', name: 'Parc d’attractions', tagline: 'La file d’attente est suspecte.',
  density: 1,
  ...b.finish(),
  bounds: { x0: -36, x1: 36, y0: -1, y1: 40, z0: -30, z1: 30 },
  solids: [{ x0: -70, x1: 70, y0: -4, y1: 0, z0: -70, z1: 70 }, ...b.solids], visuals: b.visuals,
  floors: [
    { x0: -70, z0: -70, x1: 70, z1: 70, y: 0, tex: 'grass', a: '#9be07a', b: '#8bd46a', scale: 8 }, { x0: -15, z0: -14, x1: 15, z1: 18, y: 0.02, tex: 'stone', a: '#ffe3c2', b: '#f5c79b', scale: 6 },
    { x0: -34, z0: -9, x1: -17, z1: 8, y: 0.03, tex: 'rug', a: '#ffc531', b: '#ff5a3c', scale: 17 }, { x0: 15, z0: -2, x1: 30, z1: 4, y: 0.02, tex: 'stone', a: '#ffe3c2', b: '#f5c79b', scale: 6 }, { x0: -32, z0: -28, x1: -18, z1: -14, y: 0.03, tex: 'stone', a: '#8a7bb5', b: '#75669f', scale: 5 },
  ],
  zones: [...zones,
    { name: 'place sud', x0: -17, x1: 16, z0: 8.5, z1: 12, y: 0, n: 5, types: [...SNACK, 'drum'] }, { name: 'coin sud-est', x0: 19, x1: 34, z0: 16, z1: 28, y: 0, n: 7, types: ['flower', 'cone', 'popcorn', 'ball', 'gnome'] },
    { name: 'nord-est', x0: 10, x1: 34, z0: -17.5, z1: -9, y: 0, n: 7, types: [...SNACK, 'flower', 'cone'] }, { name: 'nord-ouest', x0: -15, x1: -9, z0: -28, z1: -9, y: 0, n: 4, types: ['flower', 'drum', 'ice'] }, { name: 'sud-ouest', x0: -34, x1: -19, z0: 24, z1: 28.5, y: 0, n: 4, types: ['flower', 'can', 'gnome'] },
  ],
  interacts: [{ name: 'l’orgue du carrousel', kind: 'radio', x: 0, y: 3, z: 1.4 }, { name: 'la machine à barbe à papa', kind: 'blender', x: -12, y: 1.4, z: 24 }],
  clear: [...b.clear, { x0: -5, x1: 5, z0: 12.4, z1: 17.6 }],
  propSpawns: [[-12, 0, 0], [12, 0, 0], [0, 0, 9.5], [-11, 0, -12], [11, 0, -12], [-21, 0, 4], [-25, 0, -16.6], [22, 0, 3], [18, 0, -14], [-33, 0, 18], [24, 0, 20], [-16, 0, 15]],
  hunterSpawn: [0, 0, 14.4],
  rooms: [{ name: 'Parc', x0: -36, z0: -30, x1: 36, z1: 30 }],
  sky: { top: '#7a8cf5', bottom: '#ffd2b8', fog: '#f4dfe4', sun: '#ffe6bf', ground: '#e7b69c' },
};
