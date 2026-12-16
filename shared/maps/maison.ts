// MAISON GÉANTE — 1 unité ≈ 10 cm. x : ouest(-) → est(+), z : nord(-) → sud(+). Pas de toit : c'est une maison de poupée.
import { box, cyl, sph, cone, torus } from '../prims.ts';
import { Builder, SKY } from './builder.ts';
import type { MapDef } from './types.ts';

const b = new Builder('maison');
const H = 12, CREAM = '#fff6e3', INK = '#2c3350', WOOD = '#c98249', DWOOD = '#9c5f35', LWOOD = '#e9b87a';
const K = '#8fdcc4', S = '#ffcf7a', E = '#9cc9f7', P = '#f7a8b8', B = '#a9e3ea', OUT = '#f6e2c4';

// ───────── Murs ─────────
b.wall('x', -30, -40.4, 40.4, H, OUT, K, []);            // façade nord (peinte par pièce ci-dessous)
b.draw(box(3, 0, -29.55, 29.2, H, 0.12, E, { r: 0 }), box(29, 0, -29.55, 21.2, H, 0.12, P, { r: 0 }));
b.wall('z', -40, -30, 10, H, OUT, K);
b.wall('z', 40, -30, 10, H, B, OUT);
b.draw(box(39.55, 0, -19, 0.12, H, 21.2, P, { r: 0 }));
b.wall('x', 10, -40.4, -12, H, K, OUT, [{ at: -26, w: 3.4, h: 3.6 }]);   // chatière
b.wall('x', 10, -12, 18, H, S, OUT, [{ at: 3, w: 11, h: 9 }]);            // baie vitrée
b.wall('x', 10, 18, 40.4, H, B, OUT);
b.wall('z', -12, -30, -14, H, K, E, [{ at: -22, w: 5, h: 8 }]);
b.wall('z', -12, -14, 10, H, K, S, [{ at: 5, w: 6, h: 8 }]);
b.wall('x', -14, -12, 18, H, E, S, [{ at: 9, w: 5, h: 8 }]);
b.wall('z', 18, -30, -8, H, E, P, [{ at: -19, w: 5, h: 8 }]);
b.draw(box(17.55, 0, -11, 0.1, H, 5.2, S, { r: 0 }));
b.wall('z', 18, -8, 10, H, S, B, [{ at: 0, w: 5, h: 8 }]);
b.wall('x', -8, 18, 40, H, P, B, [{ at: 31, w: 5, h: 8 }]);

// ───────── Cuisine ─────────
b.block(-27, 0, -27.6, 18, 6.4, 4.4, '#fff1d6', { r: 0.1 }).block(-27, 6.4, -27.5, 18.4, 0.6, 4.8, '#e58a5f', { r: 0.15 });
for (const [i, x] of [-33.6, -29.2, -24.8, -20.4].entries()) {
  const top = 1.6 * (i + 1), d = 3.4 - i * 0.5; // tiroirs ouverts = escalier
  b.block(x, top - 1.3, -25.4 + d / 2, 3.9, 1.3, d, ['#ffc531', '#ff8a5c', '#ffc531', '#ff8a5c'][i], { r: 0.1 });
  b.draw(sph(x, top - 0.9, -25.4 + d - 0.05, 0.5, 0.4, 0.4, INK));
}
b.draw(cyl(-34, 7, -28, 2, 0.1, 2, INK), cyl(-31.6, 7, -28, 2, 0.1, 2, INK), torus(-34, 6.1, -28, 1.5, 0.1, 1.5, '#ff5a3c', { rx: Math.PI / 2 }));
b.block(-22, 7, -27.2, 3, 1.7, 2.4, '#4aa8ff', { r: 0.3 }).draw(box(-22, 7.3, -25.95, 1.8, 0.9, 0.06, CREAM));   // boîte à pain
b.block(-28, 9.9, -28.6, 17, 0.4, 2.2, WOOD);                                                              // étagère
b.block(-15.4, 0, -27.4, 5.2, 12.5, 4.6, '#ff6b52', { r: 0.6 }).draw(box(-15.4, 7.6, -25.05, 5, 0.15, 0.1, '#c9402c'), box(-17.2, 8.4, -24.9, 0.35, 2.4, 0.35, CREAM), box(-17.2, 4.2, -24.9, 0.35, 2.8, 0.35, CREAM),
  box(-14.6, 9.3, -25.05, 1.2, 1.4, 0.08, '#ffe08a', { rz: 0.1 }), box(-13.9, 5, -25.05, 1.1, 1.1, 0.08, '#9be0f5', { rz: -0.15 }));
b.table(-27, -5, 14, 8, 6.2, '#ffb45c', DWOOD);
b.chair(-31, 1, 1, '#ff6b52', DWOOD).chair(-23, 1, 1, '#4aa8ff', DWOOD).chair(-31, -11, -1, '#4aa8ff', DWOOD).chair(-23, -11, -1, '#ff6b52', DWOOD);
b.block(-31, 3.4, 0.6, 2, 1.5, 1.5, '#b07cff', { r: 0.08 }).block(-23, 3.4, -10.4, 2, 1.5, 1.5, '#3ecfa4', { r: 0.08 }); // gros livres de recettes
b.block(-34.4, 0, 1.4, 2.2, 1.7, 2.2, '#ffc531', { r: 0.2 }).block(-19.6, 0, -11, 2.2, 1.7, 2.2, '#ffc531', { r: 0.2 }); // marchepieds
b.block(-37.6, 0, -14, 2.8, 4.2, 2.8, '#b9c3d4', { r: 0.8 }).draw(cyl(-37.6, 4.1, -14, 3, 0.4, 3, '#7f8ca6'));      // poubelle
b.block(-38, 0, 4, 2.8, 1.8, 6.5, LWOOD).block(-38.4, 1.8, 5.4, 2, 1.7, 3.6, WOOD);                                   // cagettes
b.draw(box(-39.5, 5, -6, 0.15, 5, 7, '#bfeaff'), box(-39.4, 5, -6, 0.2, 0.3, 7.4, CREAM), box(-39.4, 10, -6, 0.2, 0.3, 7.4, CREAM), box(-39.4, 7.4, -6, 0.2, 0.25, 7, CREAM), box(-39.4, 5, -6, 0.2, 5, 0.25, CREAM), box(-39.4, 5, -9.6, 0.2, 5, 0.3, CREAM), box(-39.4, 5, -2.4, 0.2, 5, 0.3, CREAM));
b.block(-14, 0, -8, 2.8, 5, 2.8, '#3ecfa4', { r: 0.3 }).block(-14, 0, -5.4, 2.4, 1.7, 2.2, WOOD);
b.block(-14, 3.3, -5.9, 2.4, 0.2, 1.6, WOOD);
b.block(-14, 5, -8, 1.7, 2.2, 1.7, '#ff8fc0', { r: 0.4 }).draw(cyl(-14, 7.2, -8, 1.2, 0.4, 1.2, INK));                 // mixeur (interactif)

// ───────── Salon ─────────
const SOFA = '#ff7d5c';
b.block(-8.2, 0, -4, 4.8, 3, 11, SOFA, { r: 0.5, bounce: true }).block(-10.8, 0, -4, 1.4, 6, 13, '#e8613f', { r: 0.6 }).block(-8.2, 0, 2.2, 5, 4.2, 1.6, '#e8613f', { r: 0.6 }).block(-8.2, 0, -10.2, 5, 4.2, 1.6, '#e8613f', { r: 0.6 });
b.draw(box(-5.75, 0.2, -4, 0.1, 2.5, 0.15, '#c94c2d'));
b.block(-4.2, 0, 0.5, 2.8, 1.5, 2.8, '#ffc531', { r: 0.5, bounce: true });                                             // pouf
b.table(3.5, -4, 8, 5, 3, LWOOD, DWOOD, 0.5).block(3.5, 0, -0.2, 2.4, 1.5, 1.8, '#4aa8ff', { r: 0.08 });               // table basse + magazines
b.block(16, 0, -6, 3, 3.2, 10, '#5c6b8a').block(13.4, 0, -3, 1.8, 1.6, 2.4, INK, { r: 0.2 });                          // meuble télé + console
b.block(16.6, 3.2, -6.6, 0.8, 5, 7, INK, { r: 0.2 }).draw(box(16.15, 3.6, -6.6, 0.1, 4.2, 6.2, '#7fd4ff'));            // télé
b.block(15.6, 3.2, -1.9, 1.3, 1.5, 1.7, '#ff5a3c', { r: 0.25 }).draw(cyl(14.92, 3.6, -1.9, 0.9, 0.12, 0.9, CREAM, { rz: Math.PI / 2 })); // radio
// bibliothèque
b.block(-9.2, 0, -12.6, 0.5, 10, 2.4, WOOD).block(-1.8, 0, -12.6, 0.5, 6.2, 2.4, WOOD).block(-5.5, 0, -13.5, 7.6, 10, 0.3, DWOOD);
for (const y of [0.1, 3.0, 5.9]) b.block(-5.5, y, -12.5, 7, 0.3, 2.2, WOOD);
b.block(-5.5, 9.7, -12.6, 7.9, 0.4, 2.5, WOOD);
for (const [i, x] of [4.6, 3, 1.4, -0.4].entries()) b.block(x, 0, -12.4, 1.8, 1.6 * (i + 1), 2.4, i % 2 ? '#3ecfa4' : '#ffc531', { r: 0.1 }); // escabeau
b.block(14.4, 0, 7, 2.4, 0.3, 2.4, INK).block(14.4, 0.3, 7, 0.4, 8, 0.4, INK).draw(cyl(14.4, 7.6, 7, 4, 2.6, 4, '#ffe08a', { t: 0.6 })); // lampadaire
b.block(-9.6, 0, 8, 3.2, 1.6, 2.4, WOOD).block(-10.4, 1.6, 8.4, 1.6, 1.4, 1.6, '#4aa8ff');                              // meuble à chaussures
b.draw(box(-11.5, 7, -4, 0.15, 3.6, 5.4, DWOOD), box(-11.4, 7.3, -4, 0.15, 3, 4.8, '#ffe9c2'), sph(-11.3, 7.5, -4.6, 0.1, 2, 2, '#ff5a3c'), sph(-11.3, 7.4, -3, 0.1, 1.5, 1.5, '#3ecfa4'));

// ───────── Chambre d'enfant ─────────
b.block(-4.5, 0, -26.9, 12, 2.4, 5, '#ff5a3c', { r: 0.5 }).block(-4.5, 2.4, -26.9, 11.4, 0.8, 4.6, CREAM, { r: 0.35, bounce: true }).block(-11, 0, -26.9, 0.9, 5.6, 5.4, '#c9402c', { r: 0.4 });
b.draw(sph(-9.2, 2.9, -26.9, 2, 1, 3.4, '#bfe3ff'), box(-2, 3.05, -26.9, 6, 0.25, 4.9, '#4aa8ff', { r: 0.1 }), ...[-8, 0].map(x => cyl(x, 0.1, -24.3, 2.2, 0.5, 2.2, INK, { rx: Math.PI / 2 })).map(p => ({ ...p, y: 0.85 })));
b.block(3.4, 0, -27.4, 3, 1.6, 3, '#ffc531', { r: 0.2 }).draw(box(3.4, 0.9, -25.88, 0.7, 0.5, 0.1, INK));                // coffre à jouets
b.table(12.6, -27.6, 9, 3.8, 5, '#ffc531', '#4aa8ff').chair(12.6, -22.8, 1, '#3ecfa4', '#4aa8ff').block(15.9, 0, -22.6, 2.2, 1.7, 2.2, '#ff8fc0', { r: 0.12 });
b.block(-9.6, 0, -17, 2.2, 1.7, 2.2, '#b07cff', { r: 0.15 }).block(-7.2, 0, -16.2, 2.2, 1.7, 2.2, '#3ecfa4', { r: 0.15 }).block(-9.6, 1.7, -16.4, 2, 1.7, 2, '#ff8a5c', { r: 0.15 });
b.block(0.5, 0, -19.5, 4.6, 0.9, 4.6, '#4aa8ff', { r: 0.4, bounce: true }).draw(cyl(0.5, 0.86, -19.5, 3.8, 0.1, 3.8, INK)); // trampoline
for (const [x, z] of [[14, -15.6], [16, -15.6]]) b.block(x, 0, z, 1.6, 3.4, 1.6, '#f0c48a').draw(cone(x, 3.4, z, 2, 1.6, 2, '#ff5a3c'));  // château
b.block(15, 0, -15.4, 1, 2.2, 0.8, '#f0c48a');
b.draw(...[0, 1, 2, 3, 4].map(i => sph(-6 + i * 3, 8 + (i % 2), -29.4, 1.2, 1.2, 0.1, CREAM)));

// ───────── Chambre des parents ─────────
b.block(30, 0, -24.8, 11, 2.2, 9, DWOOD, { r: 0.3 }).block(30, 2.2, -24.8, 10.6, 1.4, 8.6, CREAM, { r: 0.5, bounce: true }).block(30, 0, -29, 11.4, 7.5, 0.9, WOOD, { r: 0.4 });
b.draw(box(30, 3.4, -22.8, 11, 0.4, 5.4, '#b07cff', { r: 0.18 }), box(30, 2, -20.35, 11, 1.6, 0.3, '#b07cff'), sph(27.2, 3.3, -27.2, 4, 1.2, 2, '#ffe3ec'), sph(32.8, 3.3, -27.2, 4, 1.2, 2, '#ffe3ec'));
b.block(22, 0, -28, 3, 3.4, 2.8, WOOD).block(38, 0, -28, 3, 3.4, 2.8, WOOD).block(21.6, 0, -24.9, 2.6, 1.7, 2.6, '#ff8fc0', { r: 0.5, bounce: true }).block(37.6, 0, -24.6, 2.4, 1.7, 2.4, '#ffc531', { r: 0.12 });
b.draw(sph(22, 2, -26.55, 0.4, 0.4, 0.3, '#ffc531'), sph(38, 2, -26.55, 0.4, 0.4, 0.3, '#ffc531'));
// armoire entrouverte
b.block(39.2, 0, -14, 0.5, 11, 8, DWOOD).block(37.4, 0, -18, 4, 11, 0.5, WOOD).block(37.4, 0, -10, 4, 11, 0.5, WOOD).block(37.4, 10.6, -14, 4, 0.5, 8.4, WOOD).block(37.4, 0, -14, 4, 0.4, 8, WOOD).block(35.5, 0.4, -16, 0.4, 10.2, 3.6, LWOOD);
b.draw(sph(35.2, 5, -14.6, 0.3, 0.5, 0.5, INK), box(37.4, 9.4, -14, 0.2, 0.2, 7.6, INK), box(37.4, 4.6, -11.6, 2.4, 4.8, 0.4, '#4aa8ff', { r: 0.15 }), box(37.4, 5.2, -13, 2.4, 4.2, 0.4, '#ff5a3c', { r: 0.15 }));
// commode
b.block(22.4, 0, -9.9, 6, 5, 2.6, '#f2c18d').block(24.2, 1.8, -11.9, 2.2, 1.6, 1.6, '#ffd9a8', { r: 0.1 }).block(21, 0, -12.1, 2.6, 1.7, 1.8, '#ffd9a8', { r: 0.1 });
b.draw(box(22.4, 6, -8.5, 4.4, 4.4, 0.1, '#bfeaff'), torus(22.4, 5.8, -8.6, 4.8, 0.4, 4.8, WOOD));

// ───────── Salle de bain ─────────
b.block(33, 0, 9.2, 12, 4, 0.6, CREAM, { r: 0.25 }).block(33, 0, 4.4, 12, 4, 0.6, CREAM, { r: 0.25 }).block(27.3, 0, 6.8, 0.6, 4, 5.4, CREAM, { r: 0.25 }).block(38.7, 0, 6.8, 0.6, 4, 5.4, CREAM, { r: 0.25 }).block(33, 0, 6.8, 11, 0.8, 4.4, CREAM);
b.block(35.5, 0.8, 6.8, 2, 1.6, 2, '#ff8fc0', { r: 0.4 }).draw(cyl(39.2, 4.4, 6.8, 0.4, 2, 0.4, '#b9c3d4'), box(38.5, 6.2, 6.8, 1.6, 0.4, 0.5, '#b9c3d4'));
b.draw(...[[29, 8], [30.5, 5.8], [32, 7.6], [37.5, 5.8], [33.6, 5.6], [28.6, 6]].map(([x, z], i) => sph(x, 0.5, z, 1.6 + (i % 3) * 0.4, 1.1, 1.6 + (i % 2) * 0.5, '#ffffff')));
b.block(25.8, 0, 6.6, 2.2, 1.4, 2.6, '#3ecfa4', { r: 0.2 }).block(26.1, 1.4, 7.4, 1.4, 1.4, 1.2, '#ffc531', { r: 0.1 });
b.block(38, 0, -3.4, 3.2, 5.4, 7, '#ffffff').block(37.9, 5.4, -3.4, 3.6, 0.6, 7.4, '#4aa8ff', { r: 0.2 }).draw(cyl(38, 5.95, -3.4, 2.4, 0.1, 2.8, CREAM), box(39.3, 6, -3.4, 0.3, 1.6, 0.3, '#b9c3d4'), box(38.8, 7.4, -3.4, 1.2, 0.25, 0.35, '#b9c3d4'), box(39.5, 8, -3.4, 0.1, 3.4, 5, '#d9f4ff'));
b.block(34.8, 0, -1.4, 2, 1.6, 2.4, '#ffb45c', { r: 0.2 }).block(35.1, 0, -3.8, 1.8, 3.2, 2.2, '#ff8a5c', { r: 0.2 }).block(35.2, 0, -6, 1.8, 4.6, 2, '#ffb45c', { r: 0.2 });
b.block(20.6, 0, 6.6, 2.6, 2.9, 3, '#ffffff', { r: 0.6 }).block(20.6, 0, 8.9, 3.4, 5.4, 1.6, '#ffffff', { r: 0.4 }).draw(cyl(20.6, 2.85, 6.4, 2.8, 0.3, 3, '#4aa8ff'), sph(20.6, 5.2, 8.9, 0.9, 0.5, 0.7, '#ffc531'));
b.block(23.6, 0, 7.4, 1.6, 1.5, 1.6, WOOD, { r: 0.1 });
b.block(22.4, 0, -5.8, 4.6, 5.8, 3.6, '#f3f6fb', { r: 0.4 }).draw(cyl(22.4, 1.4, -4, 3, 0.2, 3, INK, { rx: Math.PI / 2 }), torus(22.4, 1.2, -3.95, 3.2, 0.3, 3.2, '#b9c3d4'));
b.block(26, 0, -6.2, 2, 2, 2.2, '#b07cff', { r: 0.3 });

// ───────── Jardin ─────────
const GW = '#f2cf9b';
for (let i = 0; i < 41; i++) b.draw(box(-40 + i * 2, 0, 36.3, 1.5, 5 + (i % 2) * 0.4, 0.35, i % 2 ? CREAM : '#fbe7c6', { r: 0.15 }));
for (const x of [-40.3, 40.3]) for (let i = 0; i < 13; i++) b.draw(box(x, 0, 11.6 + i * 2, 0.35, 5 + (i % 2) * 0.4, 1.5, i % 2 ? CREAM : '#fbe7c6', { r: 0.15 }));
b.block(0, 0, 36.8, 82, SKY, 1, CREAM, { hidden: true }).block(-40.6, 0, 23, 1, SKY, 28, CREAM, { hidden: true }).block(40.6, 0, 23, 1, SKY, 28, CREAM, { hidden: true });
b.draw(box(0, 1.6, 36, 80, 0.6, 0.3, '#fbe7c6'), box(0, 3.6, 36, 80, 0.6, 0.3, '#fbe7c6'));
// arbre et sa plateforme
b.block(-31, 0, 26, 2.6, 11, 2.6, DWOOD, { r: 0.8 }).block(-31, 6, 26, 9, 0.5, 8, WOOD).draw(sph(-31, 10, 26, 13, 8, 12, '#5fb548'), sph(-35, 9.6, 23, 7, 6, 7, '#78c956'), sph(-27, 10.5, 29, 8, 6.4, 8, '#78c956'), sph(-30, 14, 25, 8, 6, 8, '#8ad764'));
b.block(-24.6, 0, 22.4, 2.4, 1.6, 2.4, LWOOD, { r: 0.6 }).block(-24.6, 0, 25, 2.2, 3.2, 2.2, LWOOD, { r: 0.6 }).block(-25.2, 0, 27.6, 2.2, 4.8, 2.2, LWOOD, { r: 0.6 });
// table de pique-nique
b.table(21, 23, 9, 4, 4.6, GW, WOOD).block(21, 2.3, 19.6, 9, 0.5, 1.8, GW).block(21, 2.3, 26.4, 9, 0.5, 1.8, GW);
for (const x of [17.6, 24.4]) for (const z of [19.6, 26.4]) b.block(x, 0, z, 0.7, 2.3, 1, WOOD);
b.block(15, 0, 19.6, 2, 1.4, 2, '#ff5a3c', { r: 0.2 });
// piscine gonflable
for (const [x, z, w, d] of [[2, 22.4, 10, 1], [2, 31.6, 10, 1], [-3.2, 27, 1, 10.2], [7.2, 27, 1, 10.2]] as const) b.block(x, 0, z, w, 1.3, d, '#ff8fc0', { r: 0.5 });
b.draw(box(2, 0.02, 27, 9.6, 0.5, 8.4, '#6fd3ff', { r: 0.1 }), sph(0, 0.45, 25, 1.4, 0.14, 1, '#c9f1ff'), sph(4, 0.45, 29, 2, 0.14, 1.2, '#c9f1ff'));
// niche
b.block(34, 0, 33.8, 7, 4.6, 0.5, '#ff8a5c').block(30.7, 0, 31.2, 0.5, 4.6, 5.4, '#ff8a5c').block(37.3, 0, 31.2, 0.5, 4.6, 5.4, '#ff8a5c').block(31.7, 0, 28.6, 2.2, 4.6, 0.5, '#ff8a5c').block(36.3, 0, 28.6, 2.2, 4.6, 0.5, '#ff8a5c').block(34, 4.6, 31.2, 8, 0.6, 6.6, '#c9402c', { r: 0.2 });
b.block(29.2, 0, 31, 2, 1.6, 2.4, LWOOD).block(29.2, 0, 33.4, 2, 3.3, 2.2, LWOOD);
// barbecue
b.block(34, 2.6, 17, 4.4, 2, 4.4, INK, { r: 0.9 });
for (const [x, z] of [[32.6, 15.8], [35.4, 15.8], [34, 18.4]]) b.block(x, 0, z, 0.4, 2.7, 0.4, '#7f8ca6');
b.draw(cyl(34, 4.6, 17, 4.2, 0.1, 4.2, '#ff7d3c'));
// potager et haies (petit labyrinthe)
for (const z of [30.4, 33.6]) b.block(-14, 0, z, 12, 0.6, 2, '#7a4a2c', { r: 0.15 }).draw(...[0, 1, 2, 3, 4].map(i => sph(-19 + i * 2.5, 0.55, z, 0.8, 0.5, 0.8, '#78c956')));
for (const [x, z, w, d] of [[-16, 16, 8, 1.4], [-20.6, 19, 1.4, 7], [-13, 20.5, 8, 1.4], [-9, 24, 1.4, 5], [-16, 25, 6, 1.4]] as const) b.block(x, 0, z, w, 2.8, d, '#4da045', { r: 0.4 }).draw(...Array.from({ length: Math.round(Math.max(w, d) / 1.7) }, (_, i) => { const L = Math.max(w, d), o = -L / 2 + 0.9 + i * 1.7; return sph(x + (w > d ? o : 0), 2.4, z + (w > d ? 0 : o), 1.7, 0.8, 1.6, '#69bf4f'); }));
b.draw(...Array.from({ length: 26 }, (_, i) => { const x = -38 + ((i * 37) % 76), z = 14 + ((i * 53) % 20); return sph(x, 0, z, 0.35, 0.3, 0.35, ['#ffffff', '#ffc531', '#ff8fc0'][i % 3]); }));

const KITCHEN = ['mug', 'pan', 'toaster', 'apple', 'cereal', 'milk', 'ketchup', 'kettle'];
const LIVING = ['cushion', 'books', 'plant', 'lamp', 'gamepad', 'vase', 'mug'];
const KIDS = ['teddy', 'cube', 'ball', 'robot', 'gift', 'gamepad', 'books'];
const ROOM = ['clock', 'books', 'cushion', 'lamp', 'shoe', 'vase', 'teddy'];
const BATH = ['duck', 'shampoo', 'paper', 'brush', 'sponge'];
const GARDEN = ['flower', 'gnome', 'can', 'mushroom', 'pumpkin', 'ball'];

// ───────── Meubles dans lesquels on peut se transformer ─────────
b.item('Boîte à pain', 'une', -23.6, -20.4, -28.5, -25.5, 6.9, 8.8).item('Étagère', 'une', -37, -19, -30, -27, 9.5, 11).item('Plan de travail', 'un', -36.6, -17.9, -30, -21, -1, 7.3).item('Frigo', 'un', -18.1, -12.6, -30, -24)
  .item('Livre de recettes', 'un', -32.5, -29.5, 0, 1.2, 3.3, 3.5).item('Livre de recettes', 'un', -24.5, -21.5, -11, -10, 3.3, 3.5).item('Table à manger', 'une', -34.1, -19.9, -9.1, -0.9)
  .item('Chaise rouge', 'une', -33, -29, -0.8, 3).item('Chaise bleue', 'une', -25, -21, -0.8, 3).item('Chaise bleue', 'une', -33, -29, -13, -9.2).item('Chaise rouge', 'une', -25, -21, -13, -9.2)
  .item('Marchepied', 'un', -35.5, -33.3, 0, 3).item('Marchepied', 'un', -20.7, -18.5, -12, -10).item('Poubelle', 'une', -39, -36, -15.5, -12.5).item('Cagettes', 'des', -39.6, -36, 0, 8)
  .item('Mixeur', 'un', -15.5, -12.5, -9.5, -6.5, 4.9).item('Meuble à mixeur', 'un', -15.6, -12.4, -9.6, -4);
b.item('Canapé', 'un', -11.6, -5.6, -10.9, 3.1, -1, 6).item('Pouf', 'un', -5.5, -3, -1, 2).item('Table basse', 'une', -0.6, 7.6, -6.6, -1.4).item('Magazines', 'des', 2, 5, -1.3, 1).item('Télé', 'une', 15.9, 17, -10.2, -3, 3.1).item('Radio', 'une', 14.5, 16.5, -3, -1, 3.1)
  .item('Meuble télé', 'un', 14.5, 17.6, -11, -1, -1, 3).item('Console', 'une', 12.4, 14.4, -4.3, -1.7).item('Bibliothèque', 'une', -9.7, -1.5, -14, -11.2).item('Escabeau', 'un', -1, 5.6, -13.8, -11).item('Lampadaire', 'un', 12, 16.8, 5, 9).item('Meuble à chaussures', 'un', -11.5, -7.5, 6.5, 9.5);
b.item('Lit voiture', 'un', -11.6, 1.6, -29.5, -24, -1, 6).item('Coffre à jouets', 'un', 1.8, 5, -29, -25.8).item('Bureau', 'un', 8, 17.2, -29.6, -25.6).item('Chaise verte', 'une', 10.7, 14.5, -25, -20.9).item('Gros cube', 'un', 14.7, 17.1, -23.8, -21.4).item('Pile de cubes', 'une', -10.8, -8.4, -18.2, -15.2).item('Gros cube', 'un', -8.3, -6, -17.4, -15).item('Trampoline', 'un', -2, 3, -22, -17).item('Château de sable', 'un', 13, 17, -16.6, -14.8);
b.item('Grand lit', 'un', 24, 36, -29.8, -20).item('Table de chevet', 'une', 20.4, 23.6, -29.5, -26.4).item('Table de chevet', 'une', 36.4, 39.6, -29.5, -26.4).item('Pouf', 'un', 20.2, 23, -26.3, -23.5).item('Tabouret', 'un', 36.3, 38.9, -25.9, -23.3).item('Armoire', 'une', 35, 39.6, -18.4, -9.6).item('Commode', 'une', 19, 26, -13.1, -8.4);
b.item('Baignoire', 'une', 26.9, 39.3, 4, 9.6).item('Marchepied', 'un', 24.6, 26.8, 5, 8.2).item('Lavabo', 'un', 36.2, 39.7, -7.2, 0.4).item('Caisse à linge', 'une', 33.7, 36, -2.7, -0.1).item('Caisse à linge', 'une', 34, 36.1, -5, -2.75).item('Caisse à linge', 'une', 34, 36.1, -7.2, -5.1).item('Toilettes', 'des', 18.8, 22.4, 5, 9.8).item('Tabouret', 'un', 22.7, 24.5, 6.5, 8.3).item('Lave-linge', 'un', 20, 24.8, -7.7, -3.8).item('Panier à linge', 'un', 25, 27, -7.3, -5);
b.item('Arbre', 'un', -38, -26, 20, 32).item('Souche', 'une', -25.9, -23.3, 21.2, 23.7).item('Souche', 'une', -25.9, -23.3, 23.8, 26.2).item('Souche', 'une', -25.9, -23.3, 26.4, 28.9).item('Table de pique-nique', 'une', 16, 26, 18.6, 27.5).item('Glacière', 'une', 14, 15.9, 18.6, 20.6).item('Piscine gonflable', 'une', -4, 8, 21.8, 32.2)
  .item('Niche', 'une', 30.2, 38.2, 28.2, 34.2).item('Caisse en bois', 'une', 28.2, 30.1, 29.8, 32.2).item('Caisse en bois', 'une', 28.2, 30.1, 32.3, 34.5).item('Barbecue', 'un', 31.5, 36.5, 14.5, 19.5).item('Potager', 'un', -20.1, -7.9, 29.3, 31.5).item('Potager', 'un', -20.1, -7.9, 32.5, 34.7);
for (const [x, z, w, d] of [[-16, 16, 8, 1.4], [-20.6, 19, 1.4, 7], [-13, 20.5, 8, 1.4], [-9, 24, 1.4, 5], [-16, 25, 6, 1.4]]) b.item('Haie', 'une', x - w / 2, x + w / 2, z - d / 2, z + d / 2, -1, 4);

export const maison: MapDef = {
  id: 'maison', name: 'Maison Géante', tagline: 'Tu mesures 12 cm. Bonne chance avec les chaises.',
  density: 0.58,
  ...b.finish(),
  bounds: { x0: -40, x1: 40, y0: -1, y1: 40, z0: -30, z1: 36.3 },
  solids: [{ x0: -60, x1: 60, y0: -4, y1: 0, z0: -50, z1: 60 }, ...b.solids],
  visuals: b.visuals,
  floors: [
    { x0: -40, z0: -30, x1: -12, z1: 10, y: 0.02, tex: 'tile', a: '#fff6e3', b: '#f2a27e', scale: 4 },
    { x0: -12, z0: -14, x1: 18, z1: 10, y: 0.02, tex: 'wood', a: '#d8955a', b: '#c17f47', scale: 6 },
    { x0: -12, z0: -30, x1: 18, z1: -14, y: 0.02, tex: 'carpet', a: '#7cb8f2', b: '#6aa9e8', scale: 4 },
    { x0: 18, z0: -30, x1: 40, z1: -8, y: 0.02, tex: 'carpet', a: '#d9a0c9', b: '#cd90bd', scale: 4 },
    { x0: 18, z0: -8, x1: 40, z1: 10, y: 0.02, tex: 'bath', a: '#eafaff', b: '#8fd3e6', scale: 3 },
    { x0: -60, z0: 10, x1: 60, z1: 60, y: 0.01, tex: 'grass', a: '#8fd45a', b: '#7fc74d', scale: 8 },
    { x0: -60, z0: -50, x1: 60, z1: 10, y: 0, tex: 'grass', a: '#8fd45a', b: '#7fc74d', scale: 8 },
    { x0: -12, z0: 10.4, x1: 18, z1: 15, y: 0.03, tex: 'stone', a: '#f0ddc0', b: '#d9c19c', scale: 5 },
    { x0: -3.5, z0: -9, x1: 11, z1: 3, y: 0.05, tex: 'rug', a: '#3ecfa4', b: '#fff6e3', scale: 15 },
    { x0: 3, z0: -24, x1: 12, z1: -15.5, y: 0.05, tex: 'road', a: '#5c6b8a', b: '#8fd45a', scale: 9 },
    { x0: 26, z0: -1, x1: 33, z1: 3.4, y: 0.05, tex: 'rug', a: '#ff8fc0', b: '#fff6e3', scale: 7 },
  ],
  zones: [
    { name: 'plan de travail', x0: -35.5, z0: -29.2, x1: -24.4, z1: -25.8, y: 7, n: 6, types: KITCHEN, maxH: 1.8 },
    { name: 'étagère', x0: -35.5, z0: -29.4, x1: -20.5, z1: -27.8, y: 10.3, n: 6, types: ['mug', 'cereal', 'milk', 'ketchup', 'kettle'] },
    { name: 'table à manger', x0: -33.5, z0: -8.6, x1: -20.5, z1: -1.4, y: 6.2, n: 9, types: KITCHEN },
    { name: 'sol cuisine ouest', x0: -39, z0: -23, x1: -35.6, z1: 0, y: 0, n: 5, types: KITCHEN },
    { name: 'sous la table', x0: -32, z0: -8, x1: -22, z1: -2, y: 0, n: 4, types: KITCHEN },
    { name: 'sol cuisine sud', x0: -35, z0: 5, x1: -15, z1: 9, y: 0, n: 5, types: [...KITCHEN, 'plant'] },
    { name: 'cagettes', x0: -39.3, z0: 1, x1: -36.8, z1: 3.4, y: 1.8, n: 1, types: ['apple', 'milk', 'pumpkin'] },
    { name: 'sol cuisine est', x0: -18, z0: -21, x1: -14, z1: -13, y: 0, n: 3, types: KITCHEN },
    { name: 'canapé', x0: -10, z0: -9, x1: -6, z1: 1, y: 3, n: 4, types: ['cushion', 'teddy', 'gamepad', 'books'] },
    { name: 'table basse', x0: 0, z0: -6.2, x1: 7, z1: -1.8, y: 3, n: 5, types: LIVING },
    { name: 'sous la table basse', x0: 0.8, z0: -5.4, x1: 6.2, z1: -2.6, y: 0, n: 2, types: ['cushion', 'gamepad', 'mug', 'books'], maxH: 2.2 },
    { name: 'meuble télé', x0: 14.6, z0: -10.9, x1: 16, z1: -3, y: 3.2, n: 2, types: ['gamepad', 'vase', 'mug', 'clock'] },
    { name: 'bibliothèque basse', x0: -8.8, z0: -13.2, x1: -2.2, z1: -11.5, y: 0.4, n: 3, types: ['books', 'vase', 'clock', 'cube'] },
    { name: 'bibliothèque milieu', x0: -8.8, z0: -13.2, x1: -2.2, z1: -11.5, y: 3.3, n: 3, types: ['books', 'vase', 'clock', 'cube'] },
    { name: 'bibliothèque haute', x0: -8.8, z0: -13.2, x1: -2.2, z1: -11.5, y: 6.2, n: 3, types: ['books', 'vase', 'clock', 'robot'] },
    { name: 'sol salon', x0: -11, z0: -1, x1: 17, z1: 9, y: 0, n: 8, types: [...LIVING, 'shoe', 'ball'] },
    { name: 'sol salon nord', x0: 11, z0: -13, x1: 17, z1: -11.5, y: 0, n: 2, types: ['plant', 'gift', 'cushion'] },
    { name: 'lit enfant', x0: -8, z0: -29, x1: 1, z1: -24.8, y: 3.2, n: 4, types: ['teddy', 'ball', 'cushion', 'robot'] },
    { name: 'bureau', x0: 8.4, z0: -29.2, x1: 16.8, z1: -26, y: 5, n: 5, types: ['books', 'lamp', 'clock', 'robot', 'gamepad', 'mug'] },
    { name: 'sol enfant', x0: -11, z0: -23, x1: 12, z1: -15, y: 0, n: 9, types: KIDS },
    { name: 'sous le bureau', x0: 9, z0: -28.6, x1: 16, z1: -25.4, y: 0, n: 3, types: KIDS },
    { name: 'lit parents', x0: 25, z0: -28, x1: 35, z1: -21, y: 3.6, n: 4, types: ['cushion', 'teddy', 'books', 'clock'] },
    { name: 'chevet gauche', x0: 20.6, z0: -29.2, x1: 23.4, z1: -26.8, y: 3.4, n: 2, types: ['clock', 'lamp', 'books', 'mug'] },
    { name: 'chevet droit', x0: 36.6, z0: -29.2, x1: 39.4, z1: -26.8, y: 3.4, n: 2, types: ['clock', 'lamp', 'books', 'mug'] },
    { name: 'armoire', x0: 36, z0: -17.4, x1: 38.8, z1: -10.6, y: 0.4, n: 3, types: ['shoe', 'gift', 'teddy', 'cushion'] },
    { name: 'commode', x0: 19.6, z0: -11, x1: 25.2, z1: -8.8, y: 5, n: 3, types: ['vase', 'clock', 'plant', 'lamp'] },
    { name: 'sol parents', x0: 19, z0: -18, x1: 34.5, z1: -11, y: 0, n: 7, types: ROOM },
    { name: 'baignoire', x0: 28, z0: 5, x1: 34, z1: 8.6, y: 0.8, n: 4, types: ['duck', 'duck', 'sponge', 'shampoo'] },
    { name: 'lavabo', x0: 36.4, z0: -6.8, x1: 39, z1: -0.2, y: 6, n: 4, types: BATH },
    { name: 'sol salle de bain', x0: 21, z0: -3, x1: 34, z1: 3.4, y: 0, n: 6, types: BATH },
    { name: 'derrière la machine', x0: 27.6, z0: -7.4, x1: 33.6, z1: -5, y: 0, n: 1, types: BATH },
    { name: 'cabane', x0: -35, z0: 22.4, x1: -27, z1: 29.6, y: 6.5, n: 4, types: ['gnome', 'ball', 'can', 'gift'] },
    { name: 'sous l’arbre', x0: -38, z0: 19, x1: -28, z1: 34, y: 0, n: 6, types: GARDEN },
    { name: 'labyrinthe', x0: -20, z0: 17, x1: -9, z1: 29, y: 0, n: 6, types: GARDEN },
    { name: 'potager 1', x0: -19.5, z0: 29.5, x1: -8.5, z1: 31.3, y: 0.6, n: 4, types: ['pumpkin', 'mushroom', 'gnome'] },
    { name: 'potager 2', x0: -19.5, z0: 32.7, x1: -8.5, z1: 34.5, y: 0.6, n: 3, types: ['pumpkin', 'mushroom', 'can'] },
    { name: 'piscine', x0: -2, z0: 23.4, x1: 6, z1: 30.6, y: 0, n: 4, types: ['duck', 'duck', 'ball'] },
    { name: 'pique-nique', x0: 16.8, z0: 21.2, x1: 25.2, z1: 24.8, y: 4.6, n: 5, types: ['ketchup', 'apple', 'mug', 'flower', 'milk'] },
    { name: 'pelouse est', x0: 11, z0: 27.8, x1: 28, z1: 35, y: 0, n: 6, types: GARDEN },
    { name: 'niche', x0: 31.4, z0: 29.4, x1: 36.6, z1: 33.2, y: 0, n: 3, types: ['ball', 'shoe', 'teddy', 'mushroom'] },
    { name: 'façade', x0: -38, z0: 11.2, x1: -29, z1: 13.4, y: 0, n: 4, types: ['flower', 'can', 'gnome'] },
    { name: 'façade est', x0: 19, z0: 11.2, x1: 38, z1: 13.6, y: 0, n: 5, types: ['flower', 'can', 'gnome', 'pumpkin'] },
  ],
  interacts: [
    { name: 'la télé', kind: 'tv', x: 16.1, y: 5.6, z: -6.6 }, { name: 'la radio', kind: 'radio', x: 15, y: 4, z: -1.9 },
    { name: 'la chasse d’eau', kind: 'flush', x: 20.6, y: 5.2, z: 8.4 }, { name: 'le mixeur', kind: 'blender', x: -14, y: 6, z: -8 },
  ],
  clear: [
    { x0: -15, z0: -25, x1: -9, z1: -19 }, { x0: -15, z0: 2, x1: -9, z1: 8 }, { x0: 6, z0: -17, x1: 12, z1: -11.4 }, { x0: 15, z0: -22, x1: 21, z1: -16 },
    { x0: 15, z0: -3, x1: 21, z1: 3 }, { x0: 28, z0: -10.5, x1: 34, z1: -5.5 }, { x0: -3, z0: 7, x1: 9, z1: 21 }, { x0: -28, z0: 7.6, x1: -24, z1: 13 },
  ],
  propSpawns: [[-1, 0, 7], [5, 0, 6], [10, 0, 2], [-27, 0, -16], [-20, 0, 7], [9, 0, -18], [24, 0, -16], [30, 0, 1], [23, 0, 1], [-34, 0, -18], [12, 0, 6], [32, 0, -13]],
  hunterSpawn: [3, 0, 18],
  rooms: [
    { name: 'Cuisine', x0: -40, z0: -30, x1: -12, z1: 10 }, { name: 'Salon', x0: -12, z0: -14, x1: 18, z1: 10 }, { name: 'Chambre d’enfant', x0: -12, z0: -30, x1: 18, z1: -14 },
    { name: 'Chambre des parents', x0: 18, z0: -30, x1: 40, z1: -8 }, { name: 'Salle de bain', x0: 18, z0: -8, x1: 40, z1: 10 }, { name: 'Jardin', x0: -41, z0: 10, x1: 41, z1: 37 },
  ],
  sky: { top: '#4ab4f5', bottom: '#ffe9c7', fog: '#d8ecf2', sun: '#fff0cf', ground: '#e6b98a' },
  stage: { x: 3.5, y: 3, z: -3.6, cam: [1.5, 4.8, 5.2] },
};
