// LABORATOIRE SECRET — chimie, serre mutante, réacteur, accueil, stockage et salle des cuves.
import { box, cyl, sph, torus } from '../prims.ts';
import { Builder } from './builder.ts';
import type { MapDef, Zone } from './types.ts';

const b = new Builder('labo'), H = 12, INK = '#2c3350', W = '#eef4fb', G = '#8794ad', LIME = '#7bea4f', CY = '#4fe0f0', VIO = '#9b6bff', OUT = '#4a4f78', TR = '#c9d4ea', CH = '#b7d7f2', SE = '#a8dba0', RE = '#c5b4f5', AC = '#dfe6f2', ST = '#f2c79a', CU = '#9fe3dd';
const D = (at: number) => [{ at, w: 5.4, h: 8 }];
b.wall('x', -26, -34.4, 34.4, H, OUT, CH, [], TR).draw(box(1, 0, -25.55, 21.2, H, 0.12, RE, { r: 0 }), box(23, 0, -25.55, 21.2, H, 0.12, ST, { r: 0 }));
b.wall('x', 26, -34.4, 34.4, H, SE, OUT, [], TR).draw(box(1, 0, 25.55, 21.2, H, 0.12, AC, { r: 0 }), box(23, 0, 25.55, 21.2, H, 0.12, CU, { r: 0 }));
b.wall('z', -34, -26, 26, H, OUT, SE, [], TR).draw(box(-33.55, 0, -12.5, 0.12, H, 26.2, CH, { r: 0 })).wall('z', 34, -26, 26, H, CU, OUT, [], TR).draw(box(33.55, 0, -12.5, 0.12, H, 26.2, ST, { r: 0 }));
b.wall('z', -10, -26, 1, H, CH, RE, D(-12), TR).wall('z', -10, 1, 26, H, SE, AC, D(14), TR).wall('z', 12, -26, 1, H, RE, ST, D(-12), TR).wall('z', 12, 1, 26, H, AC, CU, D(14), TR);
b.wall('x', 1, -34, -10, H, CH, SE, D(-22), TR).wall('x', 1, -10, 12, H, RE, AC, D(1), TR).wall('x', 1, 12, 34, H, ST, CU, D(23), TR);

const zones: Zone[] = [], SCI = ['flask', 'scope', 'brain', 'mug', 'clock'], STOCK = ['barrel', 'carton', 'cone', 'tin'];
// ───── Chimie ─────
for (const [x, z] of [[-27, -18], [-18, -18], [-27, -8]]) { b.table(x, z, 6.4, 3.4, 3.4, W, G, 0.5).block(x + 4.1, 0, z, 1.6, 1.7, 1.8, VIO, { r: 0.3 }); zones.push({ name: `paillasse ${x},${z}`, x0: x - 3.1, x1: x + 3.1, z0: z - 1.6, z1: z + 1.6, y: 3.4, n: 3, types: SCI }, { name: `sous paillasse ${x},${z}`, x0: x - 2.2, x1: x + 2.2, z0: z - 1, z1: z + 1, y: 0, n: 1, types: ['barrel', 'shoe', 'cone'], maxH: 2.4 }); }
b.block(-22, 0, -24.4, 20, 1.6, 2.4, G).block(-22, 3.2, -24.9, 20, 0.3, 1.6, W).draw(...[0, 1, 2, 3, 4, 5].map(i => cyl(-30 + i * 3.2, 6, -25.2, 1, 2.6, 1, [LIME, CY, '#ff8fc0', '#ffc531'][i % 4]))); zones.push({ name: 'étagère chimie', x0: -31.5, x1: -12.5, z0: -25.2, z1: -23.3, y: 1.6, n: 4, types: ['flask', 'mug', 'tin'], maxH: 1.7 });
b.block(-14, 0, -5, 3, 3.2, 3, G, { r: 0.4 }).block(-14, 3.2, -5, 2.4, 1.6, 2.4, CY, { r: 0.6 }).block(-16.4, 0, -5, 1.6, 1.6, 2, VIO);
// ───── Serre mutante : champignons trampolines ─────
for (const [x, z, h, s, c] of [[-29, 8, 1.6, 5, '#ff6b8f'], [-25, 11.4, 3.2, 4.6, VIO], [-29, 14.6, 4.8, 5, '#ff8a3c'], [-18, 20, 1.6, 4.4, '#ff6b8f']] as const) b.block(x, 0, z, 1.4, h - 0.5, 1.4, '#fff6e3', { r: 0.5 }).block(x, h - 0.5, z, s, 0.5, s, c, { hidden: true, bounce: true }).draw(sph(x, h - 1.3, z, s * 1.12, 1.4, s * 1.12, c), sph(x + 1, h - 0.12, z + 0.7, 0.9, 0.25, 0.9, '#fff'), sph(x - 1, h - 0.12, z - 0.5, 0.7, 0.25, 0.7, '#fff'));
for (const [x, z] of [[-29, 21.6], [-16, 8]]) { b.block(x, 0, z, 7, 1.1, 3.4, '#8a5a38', { r: 0.15 }).draw(box(x, 1, z, 6.4, 0.16, 2.8, '#5b3a28')); zones.push({ name: `jardinière ${x}`, x0: x - 3.1, x1: x + 3.1, z0: z - 1.3, z1: z + 1.3, y: 1.1, n: 3, types: ['mutant', 'mushroom', 'pumpkin', 'plant'] }); }
b.draw(...[0, 1, 2, 3].map(i => torus(-33.4, 3 + i * 1.4, 6 + i * 4, 3, 0.3, 3, '#4da045', { ry: Math.PI / 2 })));
// ───── Réacteur ─────
b.block(1, 0, -13, 9, 1.2, 9, G, { r: 0.4 }).block(1, 1.2, -13, 3.2, 9, 3.2, CY, { hidden: true }).draw(cyl(1, 1.2, -13, 4, 0.8, 4, INK), cyl(1, 2, -13, 3, 7, 3, CY), cyl(1, 9, -13, 4, 1, 4, INK), torus(1, 1.2, -13, 5, 0.4, 5, VIO, { rx: Math.PI / 2 }), torus(1, 3.2, -13, 5, 0.4, 5, '#ff8fc0', { rx: Math.PI / 2 }));
zones.push({ name: 'socle réacteur', x0: -3.2, x1: 5.2, z0: -17.2, z1: -8.8, y: 1.2, n: 5, types: ['barrel', 'brain', 'robot', 'cone'] });
b.block(9.6, 0, -22.6, 3.6, 3.2, 5, INK, { r: 0.2 }).block(6.8, 0, -22.6, 1.8, 1.6, 3, G).draw(box(9.6, 3.2, -24.6, 3.4, 2.2, 0.3, CY, { r: 0.1 }), ...[0, 1, 2].map(i => sph(8.6 + i, 3, -21, 0.5, 0.4, 0.5, ['#ff5a3c', '#ffc531', LIME][i]))); zones.push({ name: 'pupitre de commande', x0: 8, x1: 11.2, z0: -24, z1: -20.4, y: 3.2, n: 1, types: ['mug', 'robot', 'lamp'] });
// ───── Accueil ─────
b.block(1, 0, 21.6, 10, 3.2, 2.4, '#ffffff', { r: 0.4 }).block(1, 3.2, 21.6, 10.4, 0.3, 2.8, VIO, { r: 0.12 }).block(7.4, 0, 21.4, 1.8, 1.7, 2, '#ffc531', { r: 0.2 }).draw(sph(1, 5.4, 25.2, 5, 5, 0.4, VIO), sph(1, 6.6, 25, 2.6, 2.6, 0.4, '#fff'), sph(1.3, 7.2, 24.8, 1.2, 1.4, 0.3, INK)); zones.push({ name: 'comptoir accueil', x0: -3.8, x1: 5.8, z0: 20.5, z1: 22.7, y: 3.5, n: 4, types: ['plant', 'clock', 'mug', 'scope', 'trophy'] });
b.block(-7.6, 0, 4.6, 3, 1.5, 4, '#4aa8ff', { r: 0.5, bounce: true }).block(9.8, 0, 4.6, 3, 1.5, 4, '#4aa8ff', { r: 0.5, bounce: true });
// ───── Stockage ─────
b.crates(30.6, -20.6, 1, 4, ['#c58e54', '#d9a566']).block(30.6, 0, -15.4, 4.6, 6.4, 5.8, G).block(18, 0, -22.6, 6, 1.6, 4, '#d9a566').block(16.6, 1.6, -23, 3, 1.6, 3, '#c58e54').block(17, 0, -4, 5, 1.6, 4, '#d9a566'); zones.push({ name: 'conteneur', x0: 28.6, x1: 32.8, z0: -18, z1: -12.6, y: 6.4, n: 3, types: STOCK }, { name: 'caisses nord', x0: 18.4, x1: 21, z0: -24.4, z1: -20.8, y: 1.6, n: 2, types: STOCK }, { name: 'caisses sud', x0: 14.6, x1: 19.4, z0: -5.8, z1: -2.2, y: 1.6, n: 2, types: STOCK });
// ───── Salle des cuves ─────
[[18, 22, LIME], [24, 22, '#ff8fc0'], [30, 22, CY], [30.6, 14, VIO]].forEach(([x, z, c]) => { const X = x as number, Z = z as number; b.block(X, 0, Z, 4.2, 1.6, 4.2, INK, { r: 0.3 }).block(X, 1.6, Z, 2.4, 7, 2.4, c as string, { hidden: true }).draw(cyl(X, 1.6, Z, 3.2, 6.4, 3.2, c as string), cyl(X, 8, Z, 3.8, 0.9, 3.8, INK), sph(X - 0.5, 4, Z + 1.35, 0.8, 1, 0.4, '#fff'), sph(X + 0.5, 4, Z + 1.35, 0.8, 1, 0.4, '#fff'), sph(X - 0.4, 4.2, Z + 1.5, 0.35, 0.45, 0.2, INK), sph(X + 0.6, 4.2, Z + 1.5, 0.35, 0.45, 0.2, INK)); });
b.block(16, 0, 6, 4, 1.6, 4, G, { r: 0.2 }).block(19.6, 0, 5.4, 3, 3.2, 3, W, { r: 0.2 }); zones.push({ name: 'machine cuves', x0: 18.3, x1: 20.9, z0: 4.1, z1: 6.7, y: 3.2, n: 1, types: SCI });

// ───────── Meubles dans lesquels on peut se transformer ─────────
for (const [x, z] of [[-27, -18], [-18, -18], [-27, -8]]) b.item('Paillasse', 'une', x - 3.4, x + 3.4, z - 1.8, z + 1.8).item('Tabouret', 'un', x + 3.45, x + 5, z - 1, z + 1);
b.item('Étagère de labo', 'une', -32.2, -11.8, -25.8, -23, -1, 5).item('Centrifugeuse', 'une', -15.6, -12.4, -6.6, -3.4).item('Marchepied', 'un', -17.3, -15.65, -6.1, -3.9);
for (const [x, z] of [[-29, 8], [-25, 11.4], [-29, 14.6], [-18, 20]]) b.item('Champignon géant', 'un', x - 1.4, x + 1.4, z - 1.4, z + 1.4);
for (const [x, z] of [[-29, 21.6], [-16, 8]]) b.item('Jardinière', 'une', x - 3.7, x + 3.7, z - 1.9, z + 1.9);
b.item('Réacteur', 'un', -4, 6, -18, -8).item('Pupitre de commande', 'un', 7.8, 11.5, -25.4, -20).item('Marchepied', 'un', 5.8, 7.7, -24.2, -21).item('Comptoir d’accueil', 'un', -4.4, 6.4, 20, 23.1).item('Tabouret', 'un', 6.45, 8.4, 20.3, 22.5).item('Banquette', 'une', -9.2, -6, 2.5, 6.7).item('Banquette', 'une', 8.2, 11.4, 2.5, 6.7);
b.item('Pile de cartons', 'une', 28.3, 32.9, -22.9, -18.4).item('Conteneur', 'un', 28.2, 33, -18.3, -12.4).item('Caisses', 'des', 14.9, 21.2, -24.7, -20.5).item('Caisse plate', 'une', 14.4, 19.6, -6.1, -1.9);
for (const [x, z] of [[18, 22], [24, 22], [30, 22], [30.6, 14]]) b.item('Cuve', 'une', x - 2.3, x + 2.3, z - 2.3, z + 2.3);
b.item('Machine', 'une', 13.9, 18, 3.9, 8.1).item('Machine', 'une', 18.05, 21.2, 3.8, 7);

export const labo: MapDef = {
  id: 'labo', name: 'Laboratoire secret', tagline: 'Ne touche à rien. Surtout si ça te regarde.',
  density: 1,
  ...b.finish(),
  bounds: { x0: -34, x1: 34, y0: -1, y1: 40, z0: -26, z1: 26 },
  solids: [{ x0: -60, x1: 60, y0: -4, y1: 0, z0: -50, z1: 50 }, ...b.solids], visuals: b.visuals,
  floors: [
    { x0: -60, z0: -50, x1: 60, z1: 50, y: 0, tex: 'stone', a: '#4a4770', b: '#3d3a60', scale: 8 },
    { x0: -34, z0: -26, x1: -10, z1: 1, y: 0.02, tex: 'bath', a: '#f5fbff', b: '#a7cdf0', scale: 4 }, { x0: -34, z0: 1, x1: -10, z1: 26, y: 0.02, tex: 'grass', a: '#79c95b', b: '#69b94f', scale: 8 },
    { x0: -10, z0: -26, x1: 12, z1: 1, y: 0.02, tex: 'tile', a: '#d9cffa', b: '#b7a6ee', scale: 5 }, { x0: -10, z0: 1, x1: 12, z1: 26, y: 0.02, tex: 'tile', a: '#ffffff', b: '#d3dcec', scale: 5 },
    { x0: 12, z0: -26, x1: 34, z1: 1, y: 0.02, tex: 'stone', a: '#e0b487', b: '#c99c70', scale: 6 }, { x0: 12, z0: 1, x1: 34, z1: 26, y: 0.02, tex: 'bath', a: '#dffaf6', b: '#6fcfc6', scale: 4 }, { x0: -5, z0: 10, x1: 7, z1: 18.6, y: 0.04, tex: 'rug', a: '#9b6bff', b: '#ffffff', scale: 12 },
  ],
  zones: [...zones,
    { name: 'sol chimie', x0: -33, x1: -12, z0: -14.4, z1: -11, y: 0, n: 3, types: ['barrel', 'cone', 'plant', 'robot'] }, { name: 'sol chimie sud', x0: -33, x1: -17.5, z0: -4.4, z1: -1, y: 0, n: 3, types: ['barrel', 'flask', 'brain'] }, { name: 'serre sol', x0: -23, x1: -11, z0: 11, z1: 25, y: 0, n: 7, types: ['mutant', 'mushroom', 'flower', 'can', 'gnome'] }, { name: 'sous champignons', x0: -33, x1: -24, z0: 5, z1: 18, y: 0, n: 3, types: ['mushroom', 'mutant'], maxH: 2.2 },
    { name: 'réacteur sol', x0: -9, x1: 5, z0: -25, z1: -19, y: 0, n: 4, types: ['barrel', 'cone', 'robot'] }, { name: 'réacteur sud', x0: -9, x1: 11, z0: -7, z1: -2.6, y: 0, n: 4, types: ['barrel', 'brain', 'plant'] }, { name: 'accueil sol', x0: -9, x1: 11, z0: 7.4, z1: 10, y: 0, n: 4, types: ['plant', 'cone', 'books', 'robot'] },
    { name: 'stock sol', x0: 13, x1: 27.5, z0: -19.6, z1: -6.6, y: 0, n: 7, types: STOCK }, { name: 'stock sud', x0: 20.5, x1: 33, z0: -9.6, z1: -1, y: 0, n: 4, types: STOCK }, { name: 'cuves sol', x0: 14, x1: 27.6, z0: 9, z1: 19, y: 0, n: 6, types: ['barrel', 'brain', 'flask', 'duck'] }, { name: 'cuves est', x0: 23, x1: 33, z0: 3, z1: 10.6, y: 0, n: 4, types: ['barrel', 'cone', 'brain'] },
  ],
  interacts: [{ name: 'la centrifugeuse', kind: 'blender', x: -14, y: 4.2, z: -5 }, { name: 'l’interphone', kind: 'radio', x: 9.6, y: 3.6, z: -23.6 }],
  clear: [...b.clear, { x0: -4, x1: 6, z0: 11, z1: 17.5 }],
  propSpawns: [[-22, 0, -12.6], [-30, 0, -3], [-13, 0, -20.5], [-20, 0, 14], [-13, 0, 22], [-6, 0, -12], [8, 0, -12], [1, 0, 8], [24, 0, -13], [22, 0, -5], [20, 0, 14], [27, 0, 8]],
  hunterSpawn: [1, 0, 13.4],
  rooms: [{ name: 'Chimie', x0: -34, z0: -26, x1: -10, z1: 1 }, { name: 'Serre', x0: -34, z0: 1, x1: -10, z1: 26 }, { name: 'Réacteur', x0: -10, z0: -26, x1: 12, z1: 1 }, { name: 'Accueil', x0: -10, z0: 1, x1: 12, z1: 26 }, { name: 'Stockage', x0: 12, z0: -26, x1: 34, z1: 1 }, { name: 'Cuves', x0: 12, z0: 1, x1: 34, z1: 26 }],
  sky: { top: '#3b2f78', bottom: '#c08be0', fog: '#b9a5dc', sun: '#f4ecff', ground: '#a99bd0' },
};
