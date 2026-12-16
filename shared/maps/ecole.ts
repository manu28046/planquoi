// ÉCOLE — deux classes et un couloir à casiers au nord-ouest, la cantine au nord-est, la cour au sud.
import { box, sph, torus } from '../prims.ts';
import { Builder } from './builder.ts';
import type { MapDef, Zone } from './types.ts';

const b = new Builder('ecole'), H = 12, INK = '#2c3350', CREAM = '#fff6e3', WOOD = '#e0a866', DW = '#9c5f35', OUT = '#e98a63', A = '#ffe09a', B = '#a9d5f7', C = '#f6bfa5', K = '#bfe3c4';
b.wall('x', -28, -36.4, 36.4, H, OUT, A); b.draw(box(3, 0, -27.55, 21.2, H, 0.12, B, { r: 0 }), box(25, 0, -27.55, 21.2, H, 0.12, C, { r: 0 }));
b.wall('z', -36, -28, 2, H, OUT, A).wall('z', 36, -28, 2, H, C, OUT);
b.wall('x', 2, -36.4, 14, H, K, OUT, [{ at: -26, w: 6, h: 8 }, { at: -2, w: 9, h: 9 }]).wall('x', 2, 14, 36.4, H, C, OUT, [{ at: 25, w: 7, h: 8 }]);
b.wall('x', -8, -36, -8, H, A, K, [{ at: -14, w: 5, h: 8 }]).wall('x', -8, -8, 14, H, B, K, [{ at: 8, w: 5, h: 8 }]);
b.wall('z', -8, -28, -8, H, A, B, [{ at: -12, w: 5, h: 8 }]).wall('z', 14, -28, -8, H, B, C, [{ at: -13, w: 5, h: 8 }]).wall('z', 14, -8, 2, H, K, C, [{ at: -3, w: 5, h: 8 }]);

const zones: Zone[] = [], DESK = ['books', 'pencils', 'globe', 'lunch', 'apple'], FLOOR = ['bag', 'ball', 'lunch', 'shoe', 'books'];
/** Pupitre + petite chaise qui sert de marche. */
const pupitre = (x: number, z: number, c: string, n: string) => { b.table(x, z, 5, 3, 3.3, WOOD, '#8794ad', 0.4).table(x, z + 2.9, 2.2, 2, 1.7, c, '#8794ad', 0.35).block(x, 1.7, z + 3.75, 2.2, 2, 0.3, c); zones.push({ name: n, x0: x - 2.4, x1: x + 2.4, z0: z - 1.4, z1: z + 1.4, y: 3.3, n: 2, types: DESK }); };
[-31, -23, -15].forEach((x, i) => pupitre(x, -16, ['#ff6b52', '#4aa8ff', '#3ecfa4'][i], 'pupitre A' + i)); [-2, 7].forEach((x, i) => pupitre(x, -16, ['#b07cff', '#ffc531'][i], 'pupitre B' + i));
for (const [x, c] of [[-22, A], [3, B]] as const) b.draw(box(x, 4, -27.4, 12, 5, 0.2, DW, { r: 0.1 }), box(x, 4.3, -27.35, 11.4, 4.4, 0.25, '#2f7a5a', { r: 0.05 }), box(x - 2, 6.6, -27.2, 5, 0.14, 0.05, CREAM), box(x - 1, 5.8, -27.2, 3.4, 0.14, 0.05, CREAM), sph(x + 4, 5.4, -27.2, 1.4, 1.4, 0.05, '#ffc531'), box(x, 3.8, -27.1, 12, 0.2, 0.6, c));
b.table(-29, -23.6, 8, 3, 3.4, '#ff8a5c', DW).block(-24, 0, -23.6, 1.8, 1.7, 2, '#ffc531'); zones.push({ name: 'bureau prof', x0: -32.8, x1: -25.2, z0: -25, z1: -22.2, y: 3.4, n: 3, types: ['globe', 'apple', 'clock', 'trophy', 'pencils'] });
// étagère de la classe B
b.block(-6.4, 0, -22, 2.2, 1.7, 6, WOOD).block(-6.9, 1.7, -23.4, 1.2, 1.6, 3, '#4aa8ff').block(12, 0, -24, 2.8, 1.7, 5, WOOD); zones.push({ name: 'meuble B', x0: 10.7, x1: 13.3, z0: -26.4, z1: -21.6, y: 1.7, n: 2, types: ['globe', 'trophy', 'plant'] }, { name: 'meuble B ouest', x0: -7.4, x1: -5.4, z0: -21.8, z1: -19.1, y: 1.7, n: 1, types: ['books', 'globe'] });
// ───── Casiers ouverts du couloir ─────
for (let i = 0; i < 5; i++) { const x = -19.6 + i * 2.6, c = ['#4aa8ff', '#ff6b52'][i % 2]; b.block(x - 1.3, 0, 0.5, 0.25, 8, 2.2, c); if (i < 4) { b.block(x, 0, 0.5, 2.4, 0.3, 2.2, c).block(x, 3.4, 0.5, 2.4, 0.25, 2.2, c); zones.push({ name: 'casier ' + i, x0: x - 1.1, x1: x + 1.1, z0: -0.5, z1: 1.5, y: 0.3, n: 1, types: ['bag', 'shoe', 'ball', 'lunch'] }); } }
b.block(-14.4, 8, 0.5, 10.8, 0.4, 2.4, INK); b.block(-32, 0, -7, 6, 1.7, 1.6, WOOD).block(-0.5, 0, -6.6, 5, 1.7, 1.8, WOOD).draw(box(-4, 4.5, -7.5, 5, 3.4, 0.15, DW), box(-5, 5, -7.45, 1.3, 1.6, 0.2, CREAM), box(-3.2, 5.6, -7.45, 1.5, 1.3, 0.2, '#ffc531'));
zones.push({ name: 'banc couloir', x0: -34.6, x1: -29.4, z0: -7.6, z1: -6.4, y: 1.7, n: 1, types: ['bag', 'shoe'] });
// ───── Cantine ─────
for (const z of [-20, -11]) { b.table(25, z, 14, 3.4, 3.3, '#8fdcc4', '#8794ad', 0.4); for (const s of [-1, 1]) b.block(25, 1.3, z + s * 3, 14, 0.4, 1.6, '#ffb45c').block(19, 0, z + s * 3, 0.6, 1.3, 1.2, '#8794ad').block(31, 0, z + s * 3, 0.6, 1.3, 1.2, '#8794ad'); zones.push({ name: 'table cantine ' + z, x0: 18.4, x1: 31.6, z0: z - 1.6, z1: z + 1.6, y: 3.3, n: 5, types: ['mug', 'apple', 'milk', 'burger', 'lunch', 'ketchup'] }, { name: 'sous table ' + z, x0: 20, x1: 30, z0: z - 1.2, z1: z + 1.2, y: 0, n: 2, types: FLOOR, maxH: 2.4 }); }
b.block(26, 0, -26, 18, 3.4, 2.6, '#f3f6fb', { r: 0.2 }).block(26, 3.4, -26, 18.4, 0.2, 2.9, '#ff8a5c').block(15.9, 0, -26, 1.8, 1.8, 2.2, WOOD).draw(box(26, 8, -26.4, 18, 0.5, 2, '#b9c3d4')); zones.push({ name: 'self', x0: 18, x1: 34, z0: -27.1, z1: -24.9, y: 3.6, n: 5, types: ['pan', 'burger', 'cheese', 'kettle', 'milk', 'pineapple'] });
// ───── Cour de récréation ─────
b.fence(-36, 2, 36, 30, false); for (let i = 0; i < 37; i++) b.draw(box(-36 + i * 2, 0, 30, 0.35, 6, 0.35, '#4aa8ff')); for (const x of [-36, 36]) for (let i = 0; i < 14; i++) b.draw(box(x, 0, 3 + i * 2, 0.35, 6, 0.35, '#4aa8ff')); b.draw(box(0, 5, 30, 72, 0.4, 0.4, '#ffc531'), box(0, 1, 30, 72, 0.4, 0.4, '#ffc531'), box(-36, 5, 16, 0.4, 0.4, 28, '#ffc531'), box(36, 5, 16, 0.4, 0.4, 28, '#ffc531'));
// toboggan : marches, plateforme, pente
b.block(-32, 0, 23, 2, 1.6, 4, '#ffc531').block(-30, 0, 23, 2, 3.2, 4, '#ffc531').block(-26.5, 4.4, 23, 5, 0.5, 5, '#ff5a3c'); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.block(-26.5 + sx * 2.2, 0, 23 + sz * 2.2, 0.5, 8.5, 0.5, '#4aa8ff'); b.draw(box(-26.5, 8.4, 23, 5.8, 0.4, 5.8, '#3ecfa4', { r: 0.15 })).ramp(-24, -15, 23, 2.6, 4.9, 0.1, '#ffc531'); zones.push({ name: 'toboggan', x0: -28.4, x1: -24.8, z0: 21, z1: 25, y: 4.9, n: 2, types: ['ball', 'teddy', 'bag'] }, { name: 'sous toboggan', x0: -28.5, x1: -24.6, z0: 21, z1: 25, y: 0, n: 2, types: FLOOR });
// bac à sable
for (const [x, z, w, d] of [[-4, 17, 11, 0.8], [-4, 25.2, 11, 0.8], [-9.1, 21.1, 0.8, 7.5], [1.1, 21.1, 0.8, 7.5]]) b.block(x, 0, z, w, 0.8, d, DW, { r: 0.2 }); b.draw(box(-4, 0, 21, 9.6, 0.15, 7.6, '#f2d492', { r: 0.02 })); zones.push({ name: 'bac à sable', x0: -8.4, x1: 0.4, z0: 17.8, z1: 24.4, y: 0, n: 5, types: ['duck', 'ball', 'can', 'cone', 'cube'] });
// arbre, cage à grimper, panier de basket, marelle
b.block(25, 0, 22, 2.4, 11, 2.4, DW, { r: 0.8 }).block(25, 0, 22, 6, 1.6, 6, WOOD, { r: 0.3 }).draw(sph(25, 9.5, 22, 11, 8, 11, '#5fb548'), sph(21.6, 9, 20, 6, 5, 6, '#78c956'), sph(28, 11.5, 24, 7, 5.6, 7, '#8ad764')); zones.push({ name: 'banc arbre', x0: 22.2, x1: 23.7, z0: 19.2, z1: 24.8, y: 1.6, n: 2, types: ['bag', 'lunch', 'books'] });
b.block(11, 0, 24, 2.4, 1.6, 2.4, '#ff5a3c').block(13.4, 0, 24, 2.4, 3.2, 2.4, '#ffc531').block(13.4, 0, 26.4, 2.4, 4.8, 2.4, '#3ecfa4').block(11, 0, 26.4, 2.4, 6, 2.4, '#4aa8ff'); zones.push({ name: 'cubes géants', x0: 9.9, x1: 12.1, z0: 25.3, z1: 27.5, y: 6, n: 1, types: ['trophy', 'ball'] });
b.block(34, 0, 11, 0.5, 8, 0.5, INK).draw(box(33.4, 6.4, 11, 0.3, 3, 4, CREAM), torus(32.4, 5.8, 11, 1.8, 0.16, 1.8, '#ff5a3c', { rx: Math.PI / 2 }));
b.draw(...[0, 1, 2, 3, 4, 5, 6].map(i => box(10 + i * 2.1, 0.01, 11, 1.9, 0.05, 1.9, ['#ff8fc0', '#ffc531', '#8fdcf5'][i % 3], { r: 0.02 })));

// ───────── Meubles dans lesquels on peut se transformer ─────────
for (const x of [-31, -23, -15, -2, 7]) b.item('Pupitre', 'un', x - 2.6, x + 2.6, -17.6, -14.4).item('Petite chaise', 'une', x - 1.2, x + 1.2, -14.3, -11.9);
b.item('Bureau du prof', 'un', -33.1, -24.9, -25.3, -21.9).item('Tabouret', 'un', -24.8, -23, -24.8, -22.4).item('Meuble bas', 'un', -7.6, -5.2, -25.1, -18.9).item('Meuble bas', 'un', 10.5, 13.5, -26.6, -21.4).item('Casiers', 'des', -21.1, -8.8, -0.8, 1.8).item('Banc', 'un', -35.1, -28.9, -7.6, -6).item('Banc', 'un', -3.1, 2.1, -7.4, -5.6);
for (const z of [-20, -11]) { b.item('Table de cantine', 'une', 17.9, 32.1, z - 1.8, z + 1.8); for (const s of [-3, 3]) b.item('Banc de cantine', 'un', 17.9, 32.1, z + s - 0.9, z + s + 0.9); }
b.item('Self', 'un', 16.9, 35.3, -27.4, -24.6, -1, 6).item('Marchepied', 'un', 14.9, 16.8, -27.2, -24.8).item('Toboggan', 'un', -33.1, -14.9, 20, 26).item('Bac à sable', 'un', -9.8, 1.8, 16.4, 25.8).item('Arbre', 'un', 19, 30, 18, 27).item('Cubes à grimper', 'des', 9.7, 14.7, 22.7, 27.7).item('Panier de basket', 'un', 32, 34.6, 8.8, 13.2);

export const ecole: MapDef = {
  id: 'ecole', name: 'École', tagline: 'Interdit de courir, conseillé de se cacher.',
  density: 1,
  ...b.finish(),
  bounds: { x0: -36, x1: 36, y0: -1, y1: 40, z0: -28, z1: 30 },
  solids: [{ x0: -70, x1: 70, y0: -4, y1: 0, z0: -60, z1: 60 }, ...b.solids], visuals: b.visuals,
  floors: [
    { x0: -70, z0: -60, x1: 70, z1: 60, y: 0, tex: 'grass', a: '#8fd45a', b: '#7fc74d', scale: 8 }, { x0: -36, z0: 2, x1: 36, z1: 30, y: 0.01, tex: 'stone', a: '#aab4c4', b: '#96a1b3', scale: 9 },
    { x0: -36, z0: -28, x1: -8, z1: -8, y: 0.02, tex: 'wood', a: '#e5b577', b: '#d7a264', scale: 6 }, { x0: -8, z0: -28, x1: 14, z1: -8, y: 0.02, tex: 'wood', a: '#d9a16b', b: '#c98f58', scale: 6 },
    { x0: -36, z0: -8, x1: 14, z1: 2, y: 0.02, tex: 'tile', a: '#fffdf2', b: '#b9dcc0', scale: 5 }, { x0: 14, z0: -28, x1: 36, z1: 2, y: 0.02, tex: 'tile', a: '#fff6e3', b: '#f7b89a', scale: 5 }, { x0: -1, z0: -24, x1: 8, z1: -19, y: 0.04, tex: 'rug', a: '#b07cff', b: '#fff6e3', scale: 9 },
  ],
  zones: [...zones,
    { name: 'sol classe A', x0: -35, x1: -9.5, z0: -11.5, z1: -9, y: 0, n: 4, types: FLOOR }, { name: 'sol classe A nord', x0: -22, x1: -10, z0: -26.4, z1: -19, y: 0, n: 4, types: [...FLOOR, 'plant', 'globe'] }, { name: 'sol classe B', x0: -4, x1: 10, z0: -26.4, z1: -18.4, y: 0, n: 4, types: [...FLOOR, 'cube', 'robot'] },
    { name: 'couloir', x0: -35, x1: 13, z0: -5.4, z1: -1, y: 0, n: 6, types: ['bag', 'plant', 'cone', 'shoe'] }, { name: 'cantine sol', x0: 15, x1: 35, z0: -6.6, z1: 0.5, y: 0, n: 5, types: ['bag', 'plant', 'lunch', 'milk'] },
    { name: 'cour ouest', x0: -35, x1: -11, z0: 6, z1: 19, y: 0, n: 7, types: ['ball', 'bag', 'cone', 'shoe'] }, { name: 'cour est', x0: 8, x1: 31, z0: 13, z1: 28.5, y: 0, n: 7, types: ['ball', 'bag', 'cone', 'flower', 'lunch'] },
  ],
  interacts: [{ name: 'la radio de la cantine', kind: 'radio', x: 33.5, y: 4.2, z: -25.4 }],
  clear: [...b.clear, { x0: -3, x1: 7, z0: 5, z1: 13 }],
  propSpawns: [[-19, 0, -11], [-27, 0, -11], [4, 0, -11], [-30, 0, -3], [0, 0, -2], [20, 0, -5], [30, 0, -5], [25, 0, -15.5], [-30, 0, 10], [-15, 0, 12], [17, 0, 18], [30, 0, 15]],
  hunterSpawn: [2, 0, 9],
  rooms: [{ name: 'Classe A', x0: -36, z0: -28, x1: -8, z1: -8 }, { name: 'Classe B', x0: -8, z0: -28, x1: 14, z1: -8 }, { name: 'Couloir', x0: -36, z0: -8, x1: 14, z1: 2 }, { name: 'Cantine', x0: 14, z0: -28, x1: 36, z1: 2 }, { name: 'Cour', x0: -36, z0: 2, x1: 36, z1: 30 }],
  sky: { top: '#5ab8f7', bottom: '#fff1cf', fog: '#e2ecef', sun: '#fff2d0', ground: '#e0b48c' },
};
