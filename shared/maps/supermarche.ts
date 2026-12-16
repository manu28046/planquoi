// SUPERMARCHÉ — rayons, fruits, frigos, caisses au sud et réserve à l'est.
import { box, cyl, sph } from '../prims.ts';
import { Builder } from './builder.ts';
import type { MapDef, Zone } from './types.ts';

const b = new Builder('supermarche'), H = 12, INK = '#2c3350', CREAM = '#fff6e3', W = '#f7fafc', A = '#bfe8c9', OUT = '#7fc99a', R = '#e7c9a0', S = '#8794ad';
b.wall('x', -26, -34.4, 34.4, H, OUT, A).wall('x', 26, -34.4, 34.4, H, A, OUT).wall('z', -34, -26, 26, H, OUT, A).wall('z', 34, -26, 26, H, R, OUT);
b.wall('z', 21, -26, 26, H, A, R, [{ at: -15, w: 6, h: 8 }, { at: 13, w: 6, h: 8 }]);

const zones: Zone[] = [];
const FOOD = ['tin', 'cereal', 'soda', 'milk', 'ketchup'], HOUSE = ['sponge', 'shampoo', 'paper', 'mug', 'pan'], SNACK = ['cheese', 'milk', 'soda', 'tin', 'ice'], FRUIT = ['melon', 'pineapple', 'apple', 'pumpkin'];
// ───── Rayons : trois étages de chaque côté, escalier de cartons au bout ─────
([[-13, '#ff6b52', FOOD, 1], [-4, '#ffc531', HOUSE, -1], [5, '#4aa8ff', FOOD, 1], [14, '#b07cff', ['gift', 'ball', 'teddy', 'robot', 'cube'], -1]] as [number, string, string[], 1 | -1][]).forEach(([x, c, types, end], i) => {
  b.block(x, 0, -3, 4.4, 0.5, 14, c).block(x, 0.5, -3, 0.3, 8.4, 14, CREAM);
  for (const y of [2.9, 5.8, 8.6]) b.block(x, y, -3, 4.4, 0.3, 14, c, { r: 0.08 });
  b.crates(x, -3 + end * 9.2, -end as 1 | -1);
  b.draw(box(x, 9.4, -3 + end * 6, 5.2, 2, 0.3, c, { r: 0.3 }), box(x, 9.7, -3 + end * 6.02, 4.2, 1.4, 0.34, CREAM, { r: 0.2 }));
  for (const [k, y] of [0.5, 3.2, 6.1].entries()) for (const s of [-1, 1]) zones.push({ name: `rayon ${i + 1}${s < 0 ? 'a' : 'b'} étage ${k + 1}`, x0: x + (s < 0 ? -2.1 : 0.2), x1: x + (s < 0 ? -0.2 : 2.1), z0: -9.8, z1: 3.8, y, n: 3, types, maxH: 2.2 });
});
// ───── Fruits et légumes ─────
for (const z of [-11, -1]) { b.table(-27.5, z, 8, 6, 3.1, '#e9b87a', '#9c5f35').block(-22.6, 0, z, 1.8, 1.5, 2.6, '#6cc36a', { r: 0.1 }); b.draw(box(-27.5, 3.1, z - 2.9, 8, 0.5, 0.2, '#6cc36a'), box(-27.5, 3.1, z + 2.9, 8, 0.5, 0.2, '#6cc36a')); zones.push({ name: 'étal ' + z, x0: -31, x1: -24, z0: z - 2.6, z1: z + 2.6, y: 3.1, n: 6, types: FRUIT }, { name: 'sous étal ' + z, x0: -30.5, x1: -24.5, z0: z - 2, z1: z + 2, y: 0, n: 2, types: FRUIT, maxH: 2.2 }); }
b.draw(box(-33.5, 5, -6, 0.2, 4, 14, '#6cc36a', { r: 0.3 }), sph(-33.3, 5.6, -10, 0.3, 2.8, 2.8, '#ff5a3c'), sph(-33.3, 5.6, -6, 0.3, 2.8, 2.8, '#ffc531'), sph(-33.3, 5.6, -2, 0.3, 2.8, 2.8, '#9ad14b'));
// ───── Frigos au nord, boulangerie au nord-ouest ─────
b.block(-3, 0, -23.8, 34, 1.4, 3.6, W, { r: 0.2 }).block(-3, 1.4, -25.2, 34, 8, 0.8, '#9fdcf5').block(-3, 8, -24, 34, 1, 3.2, '#4aa8ff', { r: 0.2 });
for (const x of [-19.8, -8.6, 2.6, 13.8]) b.block(x, 1.4, -24, 0.5, 6.6, 3, W);
b.block(-28, 0, -21.5, 9, 2.9, 3, '#f0c48a').block(-28, 2.9, -21.5, 9.4, 0.3, 3.4, '#9c5f35').block(-22.6, 0, -20, 1.8, 1.6, 2, '#d9a566');
b.draw(box(-28, 5, -25.5, 8, 3, 0.2, '#9c5f35', { r: 0.4 }), sph(-30, 5.6, -25.3, 2.4, 1.6, 0.4, '#e0a04c'), sph(-26.6, 5.6, -25.3, 2.4, 1.6, 0.4, '#e0a04c'));
// ───── Caisses ─────
[-15, -5, 5, 15].forEach((x, i) => {
  b.block(x, 0, 15, 3, 3.2, 8, '#5c6b8a', { r: 0.2 }).block(x, 3.2, 14, 2.4, 0.15, 5.6, INK).block(x, 3.2, 18, 1.6, 1.6, 1.2, W, { r: 0.2 }).block(x - 2.5, 0, 12.4, 1.8, 1.6, 2, '#ff6b52', { r: 0.2 });
  b.block(x + 1.1, 3.2, 18.6, 0.3, 5, 0.3, '#b9c3d4').draw(cyl(x + 1.1, 8.2, 18.6, 1.8, 1.2, 1.8, i % 2 ? '#ff5a3c' : '#6cc36a'));
  zones.push({ name: 'caisse ' + (i + 1), x0: x - 1.2, x1: x + 1.2, z0: 11.4, z1: 16.6, y: 3.35, n: 2, types: [...FRUIT, ...FOOD] });
});
// ───── Caddies : on peut se cacher dedans ─────
for (const [x, z] of [[-27, 12], [-27, 18], [0, 21.8]]) {
  b.block(x, 1.4, z, 5, 0.3, 3.4, S); for (const s of [-1, 1]) b.block(x, 1.7, z + s * 1.6, 5, 2.6, 0.2, '#c5cede'); b.block(x - 2.4, 1.7, z, 0.2, 2.6, 3.4, '#c5cede').draw(box(x + 2.9, 4.4, z, 0.4, 0.4, 3.6, '#ff5a3c', { r: 0.15 }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.block(x + sx * 2, 0, z + sz * 1.3, 0.6, 1.4, 0.5, INK);
  zones.push({ name: `caddie ${x},${z}`, x0: x - 2.2, x1: x + 2.3, z0: z - 1.4, z1: z + 1.4, y: 1.7, n: 2, types: ['cereal', 'milk', 'melon', 'teddy'] });
}
// ───── Réserve : palettes à escalader ─────
b.crates(31.6, -8, 1).block(31.6, 0, -3, 4.2, 6.4, 5.4, '#d9a566').block(25, 0, -22.6, 5, 1.6, 5, '#e9bd83').block(30.8, 0, -23, 5.6, 3.2, 5, '#d9a566').block(31, 0, 21.6, 5, 3.2, 6, '#e9bd83').block(27.4, 0, 22.6, 2, 1.6, 3, '#d9a566').block(25.4, 0, 1.5, 4, 0.6, 5, '#9c5f35').block(25.4, 0.6, 1.5, 3, 1.5, 3.6, '#d9a566');
b.draw(box(31.6, 1, -0.25, 1, 0.9, 0.1, INK), box(30.8, 1, -20.45, 1.2, 1, 0.1, INK), box(33.5, 6, 8, 0.2, 4, 8, '#ff8a3c', { r: 0.2 }));
b.draw(box(-5, 6, 25.5, 16, 4.5, 0.2, '#ff5a3c', { r: 0.5 }), box(-5, 6.6, 25.45, 14.6, 3.2, 0.3, CREAM, { r: 0.4 }), ...[-9.5, -5, -0.5].map((x, i) => sph(x, 7, 25.2, 2.4, 2.4, 0.3, ['#ff5a3c', '#ffc531', '#6cc36a'][i])));

// ───────── Meubles dans lesquels on peut se transformer ─────────
[-13, -4, 5, 14].forEach((x, i) => { const e = i % 2 ? -1 : 1; b.item('Rayon', 'un', x - 2.7, x + 2.7, -10.2, 4.2).item('Pile de cartons', 'une', x - 2.3, x + 2.3, -3 + e * 9.2 - 2, -3 + e * 9.2 + 2); });
for (const z of [-11, -1]) b.item('Étal de fruits', 'un', -31.6, -23.4, z - 3.1, z + 3.1).item('Cageot', 'un', -23.3, -21.5, z - 1, z + 1);
b.item('Frigo géant', 'un', -20.6, 14.6, -25.9, -22).item('Comptoir du boulanger', 'un', -32.8, -23.2, -23.3, -19.8).item('Caisse en bois', 'une', -23.1, -21.5, -21.2, -18.8);
for (const x of [-15, -5, 5, 15]) b.item('Caisse enregistreuse', 'une', x - 1.9, x + 1.9, 11, 19.3).item('Marchepied', 'un', x - 3.5, x - 1.95, 11, 13.6);
for (const [x, z] of [[-27, 12], [-27, 18], [0, 21.8]]) b.item('Caddie', 'un', x - 2.7, x + 3.1, z - 1.9, z + 1.9);
b.item('Pile de cartons', 'une', 29.3, 33.9, -10.3, -5.8).item('Énorme carton', 'un', 29.3, 33.9, -5.7, 0).item('Grand carton', 'un', 22.4, 27.6, -25.2, -20).item('Énorme carton', 'un', 27.9, 33.8, -25.6, -20.3).item('Énorme carton', 'un', 28.5, 33.6, 18.4, 24.8).item('Carton plat', 'un', 26.2, 28.4, 21, 24.2).item('Palette', 'une', 23, 28, -1.2, 4.2);

export const supermarche: MapDef = {
  id: 'supermarche', name: 'Supermarché', tagline: 'Un Bidule acheté, un Bidule offert.',
  density: 0.7,
  ...b.finish(),
  bounds: { x0: -34, x1: 34, y0: -1, y1: 40, z0: -26, z1: 26 },
  solids: [{ x0: -60, x1: 60, y0: -4, y1: 0, z0: -50, z1: 50 }, ...b.solids], visuals: b.visuals,
  floors: [
    { x0: -60, z0: -50, x1: 60, z1: 50, y: 0, tex: 'stone', a: '#8c97a8', b: '#7c8798', scale: 8 },
    { x0: -34, z0: -26, x1: 21, z1: 26, y: 0.02, tex: 'tile', a: '#fbfdff', b: '#d5e9f1', scale: 7 },
    { x0: 21, z0: -26, x1: 34, z1: 26, y: 0.02, tex: 'stone', a: '#c9b79c', b: '#b29f83', scale: 7 },
    { x0: -33, z0: -15, x1: -21, z1: 3, y: 0.04, tex: 'grass', a: '#8fd45a', b: '#7fc74d', scale: 8 },
  ],
  zones: [...zones,
    { name: 'frigo', x0: -19, x1: 13, z0: -24.6, z1: -22.2, y: 1.4, n: 9, types: SNACK }, { name: 'boulangerie', x0: -32, x1: -24, z0: -22.9, z1: -20, y: 3.2, n: 4, types: ['cheese', 'burger', 'mug', 'toaster'] },
    { name: 'allée nord', x0: -20, x1: 18, z0: -20.5, z1: -17.8, y: 0, n: 5, types: ['basket', 'carton', 'cone', 'plant'] }, { name: 'allée centrale', x0: -19, x1: 19, z0: 9.6, z1: 11, y: 0, n: 2, types: ['basket', 'cone'] },
    { name: 'sortie', x0: -22, x1: 19, z0: 20.4, z1: 25, y: 0, n: 7, types: ['basket', 'plant', 'carton', 'flower', 'pumpkin'] }, { name: 'coin ouest', x0: -33, x1: -20, z0: 4, z1: 24.5, y: 0, n: 5, types: ['basket', 'flower', 'carton'] },
    { name: 'réserve sol', x0: 22, x1: 29, z0: -19, z1: -2, y: 0, n: 5, types: ['carton', 'barrel', 'cone', 'tin'] }, { name: 'réserve sud', x0: 22, x1: 33, z0: 5, z1: 18, y: 0, n: 6, types: ['carton', 'basket', 'cone', 'soda'] },
    { name: 'réserve haut', x0: 29.6, x1: 33.4, z0: -5.6, z1: -0.4, y: 6.4, n: 3, types: ['carton', 'gift'] }, { name: 'palette nord', x0: 28.2, x1: 33.4, z0: -25.4, z1: -20.6, y: 3.2, n: 3, types: ['carton', 'tin', 'paper'] }, { name: 'palette sud', x0: 28.8, x1: 33.4, z0: 18.8, z1: 24.4, y: 3.2, n: 3, types: ['carton', 'melon', 'soda'] },
  ],
  interacts: [{ name: 'le micro du magasin', kind: 'radio', x: -5, y: 4, z: 17.6 }, { name: 'le grille-pain géant', kind: 'blender', x: -22.6, y: 1.4, z: -20 }],
  clear: [...b.clear, { x0: -5, x1: 5, z0: 23, z1: 26 }],
  propSpawns: [[-18, 0, -18], [-8.5, 0, -2], [0.5, 0, -2], [9.5, 0, -2], [-20, 0, 8], [10, 0, 10], [26, 0, -8], [27, 0, 13], [-18, 0, 2], [18.5, 0, 2], [0, 0, 11], [24, 0, 18]],
  hunterSpawn: [-9.5, 0, 20.5],
  rooms: [{ name: 'Magasin', x0: -34, z0: -26, x1: 21, z1: 26 }, { name: 'Réserve', x0: 21, z0: -26, x1: 34, z1: 26 }],
  sky: { top: '#58bdf2', bottom: '#e9f7e4', fog: '#dcefe9', sun: '#fff6e0', ground: '#b9d6c4' },
};
