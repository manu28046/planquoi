// FERME — grange au nord-est, poulailler au nord-ouest, champ de maïs et moulin au sud-ouest, mare et potager au sud-est.
import { box, cone, cyl, sph, torus } from '../prims.ts';
import { Builder } from './builder.ts';
import type { MapDef, Zone } from './types.ts';

const b = new Builder('ferme'), INK = '#2c3350', CREAM = '#fff6e3', RED = '#e8452f', YEL = '#ffc531', HAY = '#f0c552', WOOD = '#c98249', DW = '#8f5a34', GREEN = '#5fb548', BLUE = '#4aa8ff', GREY = '#b9c3d4';
const zones: Zone[] = [], ANIMAL = ['hen', 'egg', 'bucket', 'boot'], VEG = ['corn', 'carrot', 'pumpkin', 'melon'];
b.fence(-36, -30, 36, 30);
for (let i = 0; i < 25; i++) for (const z of [-30, 30]) b.draw(box(-36 + i * 3, 0, z, 0.5, 3.6, 0.5, DW, { r: 0.1 })); for (let i = 0; i < 20; i++) for (const x of [-36, 36]) b.draw(box(x, 0, -28.5 + i * 3, 0.5, 3.6, 0.5, DW, { r: 0.1 }));
for (const y of [1.2, 2.6]) b.draw(box(0, y, -30, 72, 0.5, 0.25, WOOD), box(0, y, 30, 72, 0.5, 0.25, WOOD), box(-36, y, 0, 0.25, 0.5, 60, WOOD), box(36, y, 0, 0.25, 0.5, 60, WOOD));
// ───── Grange ─────
const H = 10; b.wall('x', -28, 7.6, 34.4, H, RED, '#c9774a', [], CREAM).wall('x', -8, 7.6, 34.4, H, '#c9774a', RED, [{ at: 21, w: 9, h: 8 }], CREAM).wall('z', 8, -28, -8, H, RED, '#c9774a', [{ at: -18, w: 5, h: 7 }], CREAM).wall('z', 34, -28, -8, H, '#c9774a', RED, [], CREAM);
b.draw(box(13, 1.5, -7.5, 5, 5, 0.12, CREAM), box(13, 1.9, -7.44, 4.2, 4.2, 0.12, RED), box(29, 1.5, -7.5, 5, 5, 0.12, CREAM), box(29, 1.9, -7.44, 4.2, 4.2, 0.12, RED));
b.block(30.5, 0, -24.6, 6, 1.6, 5.6, HAY, { r: 0.25, bounce: true }).block(24.6, 0, -25.2, 5, 3.2, 4.4, HAY, { r: 0.25, bounce: true }).block(19, 0, -25.4, 5.4, 4.8, 4.2, HAY, { r: 0.25, bounce: true });
for (const [x, y, z, w, d] of [[30.5, 0.75, -21.75, 6, 0.1], [24.6, 1.5, -22.95, 5, 0.1], [19, 2.3, -23.25, 5.4, 0.1]]) b.draw(box(x, y, z, w, 0.25, d, DW, { r: 0.02 }));
b.block(12.2, 4.4, -24, 7, 0.4, 7, WOOD).block(15.2, 0, -21, 0.6, 4.4, 0.6, DW).block(9.2, 0, -21, 0.6, 4.4, 0.6, DW); zones.push({ name: 'mezzanine', x0: 9, x1: 15.4, z0: -27.2, z1: -20.8, y: 4.8, n: 4, types: ['bucket', 'hen', 'boot', 'lamp'] }, { name: 'sous la mezzanine', x0: 9, x1: 15, z0: -27, z1: -21.6, y: 0, n: 3, types: ['barrel', 'bucket', 'carton', 'boot'] });
for (const x of [26, 31]) b.block(x, 0, -14.6, 0.5, 3.2, 8, WOOD).draw(box(x, 3.2, -14.6, 0.8, 0.3, 8.4, DW)); zones.push({ name: 'box', x0: 26.6, x1: 30.4, z0: -18, z1: -11, y: 0, n: 3, types: ANIMAL }, { name: 'grange', x0: 10, x1: 24, z0: -17, z1: -10, y: 0, n: 5, types: ['bucket', 'hen', 'boot', 'can', 'carton'] }, { name: 'foin', x0: 28, x1: 33, z0: -27, z1: -22.2, y: 1.6, n: 2, types: ANIMAL });
// ───── Poulailler sur pilotis ─────
b.block(-28, 1.6, -22, 10, 0.4, 8, WOOD); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.block(-28 + sx * 4.5, 0, -22 + sz * 3.5, 0.6, 1.6, 0.6, DW);
b.block(-28, 2, -25.8, 10, 4.4, 0.4, BLUE).block(-32.8, 2, -22, 0.4, 4.4, 7.4, BLUE).block(-23.2, 2, -22, 0.4, 4.4, 7.4, BLUE).block(-31.4, 2, -18.2, 3, 4.4, 0.4, BLUE).block(-24.6, 2, -18.2, 3, 4.4, 0.4, BLUE).draw(box(-28, 6.4, -24, 11, 0.4, 5, RED, { r: 0.1, rx: -0.3 }), box(-28, 6.4, -20, 11, 0.4, 5, RED, { r: 0.1, rx: 0.3 })).ramp(-18, -22.8, -19.6, 2.4, 0, 2, WOOD).block(-28, 0, -16.6, 3, 1, 2.4, WOOD);
zones.push({ name: 'poulailler', x0: -32.4, x1: -23.6, z0: -25.4, z1: -18.8, y: 2, n: 6, types: ['hen', 'hen', 'egg', 'egg', 'bucket'] });
// ───── Tracteur ─────
b.block(-6, 1.4, 2, 3.4, 2.4, 5, RED, { r: 0.4 }).block(-6, 1.4, 6, 4, 1.6, 3.2, RED, { r: 0.3 }).block(-6, 3, 6.6, 2.6, 0.6, 2, INK, { r: 0.2 }).block(-6, 3.6, 7.4, 2.6, 1.8, 0.5, INK, { r: 0.2 }).block(-9, 0, 6.4, 1.8, 4.4, 4.4, INK, { hidden: true }).block(-3, 0, 6.4, 1.8, 4.4, 4.4, INK, { hidden: true }).block(-8.3, 0, 0.6, 1.2, 2.4, 2.4, INK, { hidden: true }).block(-3.7, 0, 0.6, 1.2, 2.4, 2.4, INK, { hidden: true });
for (const x of [-9, -3]) b.draw(cyl(x, 1.3, 6.4, 4.4, 1.8, 4.4, INK, { rz: Math.PI / 2 }), cyl(x, 1.25, 6.4, 2.2, 1.9, 2.2, YEL, { rz: Math.PI / 2 })); for (const x of [-8.3, -3.7]) b.draw(cyl(x, 0.6, 0.6, 2.4, 1.2, 2.4, INK, { rz: Math.PI / 2 }), cyl(x, 0.55, 0.6, 1.2, 1.3, 1.2, YEL, { rz: Math.PI / 2 }));
b.draw(cyl(-5, 3.6, 1, 0.5, 2.4, 0.5, INK), sph(-7, 2.4, -0.5, 0.7, 0.7, 0.4, YEL), sph(-5, 2.4, -0.5, 0.7, 0.7, 0.4, YEL), torus(-6, 3.9, 4.9, 1.4, 0.18, 1.4, INK, { rx: -0.5 }));
// ───── Silo et moulin ─────
b.block(0.5, 0, -23, 5.6, 14, 5.6, GREY, { hidden: true }).draw(cyl(0.5, 0, -23, 6.6, 12, 6.6, GREY), sph(0.5, 9, -23, 6.6, 6, 6.6, RED), ...[2, 5, 8].map(y => cyl(0.5, y, -23, 6.8, 0.4, 6.8, '#8794ad')));
b.block(-28, 0, 22, 6, 11, 6, CREAM, { hidden: true }).draw(cyl(-28, 0, 22, 8, 11, 8, CREAM, { t: 0.7 }), cone(-28, 11, 22, 7, 3.6, 7, RED), box(-28, 0, 18.3, 2, 3.4, 0.4, DW, { r: 0.1 }), cyl(-28, 9, 18.2, 1, 1.6, 1, DW, { rx: Math.PI / 2 }), ...[0, 1].map(i => box(-28, 3.3, 17.6, 1.3, 13, 0.2, i ? '#ffe3b0' : CREAM, { r: 0.05, rz: i * Math.PI / 2 + 0.4 })));
// ───── Champ de maïs : couloirs ─────
for (const [x, z, w] of [[-13, 13.4, 14], [-9, 17, 13], [-14, 20.6, 14], [-8.4, 24.2, 13]]) { b.block(x, 0, z, w, 3, 1, GREEN, { hidden: true }); for (let i = 0; i < w / 1.15; i++) { const X = x - w / 2 + 0.6 + i * 1.15; b.draw(cyl(X, 0, z, 0.16, 3.2, 0.16, '#4da045'), sph(X, 1.4, z, 0.36, 0.95, 0.36, YEL), sph(X - 0.25, 0.5, z, 0.7, 2.2, 0.2, i % 2 ? '#69bf4f' : GREEN, { rz: 0.4 }), sph(X + 0.25, 0.7, z, 0.7, 2.3, 0.2, i % 2 ? GREEN : '#69bf4f', { rz: -0.4 })); } }
zones.push({ name: 'maïs', x0: -20, x1: -2, z0: 14.4, z1: 27.5, y: 0, n: 10, types: ['corn', 'corn', 'boot', 'pumpkin', 'bucket'] });
// ───── Charrette, bottes rondes, puits ─────
b.block(-16, 1.4, -5, 7, 0.4, 4.4, WOOD).block(-16, 1.8, -7, 7, 1.4, 0.4, WOOD).block(-16, 1.8, -3, 7, 1.4, 0.4, WOOD).block(-19.3, 1.8, -5, 0.4, 1.4, 3.6, WOOD).block(-16, 0, -5, 2.4, 1.4, 3, DW).draw(cyl(-16, 0, -7.7, 2.8, 0.5, 2.8, DW, { rx: Math.PI / 2 }), cyl(-16, 0, -2.3, 2.8, 0.5, 2.8, DW, { rx: Math.PI / 2 })).draw(box(-10.5, 1, -5, 5, 0.3, 0.4, DW, { rz: -0.2 }));
b.visuals.slice(-3, -1).forEach(p => { p.y = 1.15; }); zones.push({ name: 'charrette', x0: -18.8, x1: -12.8, z0: -6.6, z1: -3.4, y: 1.8, n: 4, types: VEG });
for (const [x, z] of [[-30, -4], [-30, 3], [-23, 9]]) b.block(x, 0, z, 3.4, 3.2, 3.2, HAY, { hidden: true, bounce: true }).draw(cyl(x, 0, z, 3.4, 3.4, 3.4, HAY, { rz: Math.PI / 2 }), torus(x, 0.3, z, 2.4, 0.24, 2.4, DW, { ry: Math.PI / 2 })); b.block(-26.4, 0, -4, 2.4, 1.6, 2.4, HAY, { r: 0.2 });
b.block(4.5, 0, 9, 4, 1.7, 4, GREY, { r: 0.4 }).draw(cyl(4.5, 1.66, 9, 2.8, 0.1, 2.8, INK), cyl(3, 1.6, 9, 0.3, 4.4, 0.3, DW), cyl(6, 1.6, 9, 0.3, 4.4, 0.3, DW), box(4.5, 5.8, 9, 5, 0.4, 4, RED, { r: 0.15 })); zones.push({ name: 'margelle', x0: 2.6, x1: 6.4, z0: 10, z1: 11, y: 1.7, n: 1, types: ['bucket', 'hen'] });
// ───── Enclos et potager, mare ─────
for (const [x, z, w, d] of [[20, 0.5, 12, 0.5], [14.2, 4.5, 0.5, 7.5], [25.8, 4.5, 0.5, 7.5], [16.4, 8.5, 4.6, 0.5], [23.6, 8.5, 4.6, 0.5]]) b.block(x, 0, z, w, 1.6, d, WOOD, { r: 0.1 }); b.draw(box(20, 0.01, 4.5, 11, 0.08, 7.4, '#a8714a', { r: 0.01 })); zones.push({ name: 'enclos', x0: 15, x1: 25, z0: 1.4, z1: 7.8, y: 0, n: 5, types: ANIMAL });
for (const z of [13.6, 17.2]) { b.block(12.5, 0, z, 10, 0.6, 2, '#7a4a2c', { r: 0.15 }); zones.push({ name: 'potager ' + z, x0: 7.8, x1: 17.2, z0: z - 0.9, z1: z + 0.9, y: 0.6, n: 5, types: VEG }); }
b.draw(cyl(27, 0.02, 21, 14, 0.1, 13, '#6fd3ff'), ...Array.from({ length: 12 }, (_, i) => sph(27 + Math.cos(i * 0.524) * 7.2, -0.3, 21 + Math.sin(i * 0.524) * 6.7, 1.8, 1.1, 1.6, GREY))); b.block(27, 0, 21, 3, 0.8, 3, '#78c956', { r: 0.35 }); zones.push({ name: 'mare', x0: 21.5, x1: 32.5, z0: 16, z1: 26, y: 0, n: 5, types: ['duck', 'duck', 'boot', 'bucket'] });
b.draw(...Array.from({ length: 30 }, (_, i) => sph(-34 + ((i * 41) % 68), 0, -6 + ((i * 29) % 34), 0.35, 0.3, 0.35, ['#ffffff', YEL, '#ff8fc0'][i % 3])));
// ───── Meubles dans lesquels on peut se transformer ─────
b.item('Botte de paille', 'une', 27.4, 33.6, -27.5, -21.6).item('Pile de paille', 'une', 22, 27.2, -27.5, -22.9).item('Grande pile de paille', 'une', 16.2, 21.8, -27.6, -23.1).item('Mezzanine', 'une', 8.6, 16, -27.6, -20.4).item('Cloison', 'une', 25, 27, -19, -10).item('Cloison', 'une', 30, 32, -19, -10)
  .item('Marche du poulailler', 'une', -29.6, -26.4, -17.9, -15.3).item('Poulailler', 'un', -33.6, -17, -26.4, -17.9).item('Tracteur', 'un', -10.2, -1.8, -1, 9).item('Silo', 'un', -3, 4, -26.5, -19.5).item('Moulin', 'un', -32.5, -23.5, 17, 26.5);
for (const [x, z, w] of [[-13, 13.4, 14], [-9, 17, 13], [-14, 20.6, 14], [-8.4, 24.2, 13]]) b.item('Rangée de maïs', 'une', x - w / 2, x + w / 2 + 0.1, z - 0.6, z + 0.6);
b.item('Charrette', 'une', -19.8, -8, -8, -2); for (const [x, z] of [[-30, -4], [-30, 3], [-23, 9]]) b.item('Botte ronde', 'une', x - 1.8, x + 1.8, z - 1.7, z + 1.7); b.item('Petite botte', 'une', -27.8, -25, -5.4, -2.6).item('Puits', 'un', 2, 7, 6.8, 11.2).item('Enclos', 'un', 13.8, 26.2, 0, 9).item('Potager', 'un', 7.4, 17.6, 12.4, 14.8).item('Potager', 'un', 7.4, 17.6, 16, 18.4).item('Îlot de la mare', 'un', 25.4, 28.6, 20.9, 21.1, -1, 0.01);

export const ferme: MapDef = {
  id: 'ferme', name: 'Ferme', tagline: 'La poule du fond ne pond rien.', density: 0.95, ...b.finish(),
  bounds: { x0: -36, x1: 36, y0: -1, y1: 40, z0: -30, z1: 30 }, solids: [{ x0: -70, x1: 70, y0: -4, y1: 0, z0: -70, z1: 70 }, ...b.solids], visuals: b.visuals,
  floors: [{ x0: -70, z0: -70, x1: 70, z1: 70, y: 0, tex: 'grass', a: '#a3d65c', b: '#93ca4e', scale: 8 }, { x0: 8, z0: -28, x1: 34, z1: -8, y: 0.02, tex: 'wood', a: '#d9a862', b: '#c79650', scale: 7 }, { x0: -13, z0: -14, x1: 14, z1: 12, y: 0.015, tex: 'stone', a: '#e6c48f', b: '#d6b179', scale: 9 }, { x0: -22, z0: 12, x1: -1, z1: 28.5, y: 0.02, tex: 'carpet', a: '#a8714a', b: '#966241', scale: 5 }],
  zones: [...zones, { name: 'cour', x0: -2, x1: 12, z0: -6, z1: 5, y: 0, n: 4, types: ['hen', 'bucket', 'can', 'boot', 'carrot'] }, { name: 'ouest', x0: -34.5, x1: -22, z0: -14, z1: 14, y: 0, n: 7, types: [...ANIMAL, 'mushroom', 'gnome'] }, { name: 'nord', x0: -16, x1: -4, z0: -28, z1: -12, y: 0, n: 5, types: ['hen', 'barrel', 'can', 'boot'] }, { name: 'est', x0: 28, x1: 35, z0: -5, z1: 12, y: 0, n: 4, types: ['flower', 'can', 'gnome', 'bucket'] }, { name: 'sud', x0: 4, x1: 19, z0: 20, z1: 28, y: 0, n: 5, types: [...VEG, 'can'] }],
  interacts: [{ name: 'la radio du tracteur', kind: 'radio', x: -6, y: 3.4, z: 4.2 }], clear: [...b.clear, { x0: -9, x1: 9, z0: -10, z1: -2 }, { x0: 18.6, x1: 21.4, z0: 6, z1: 11 }],
  propSpawns: [[-12, 0, 8], [10, 0, -2], [13, 0, -15], [22, 0, -19], [-20, 0, -12], [-12, 0, -18], [-32, 0, 11], [-15, 0, 18.8], [1, 0, 22], [20, 0, 12], [33, 0, 8], [18, 0, 25]], hunterSpawn: [0, 0, -7],
  rooms: [{ name: 'Grange', x0: 8, z0: -28, x1: 34, z1: -8 }, { name: 'Ferme', x0: -36, z0: -30, x1: 36, z1: 30 }], sky: { top: '#4fb3f2', bottom: '#fff0c9', fog: '#e8eede', sun: '#fff0cc', ground: '#d8c07a' },
};
