import type { Role } from '../shared/protocol.ts';
import { PROPS } from '../shared/props.ts';
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export function foundText(prop: string, hunter: string, form: string): string {
  const d = PROPS[form];
  if (!d) return pick([`${hunter} a ventousé ${prop}, même pas déguisé.`, `${prop} comptait sur le bluff. ${hunter}, non.`, `${hunter} a trouvé ${prop} en tenue d’Adam.`]);
  const un = `${d.un} ${d.name.toLowerCase()}`;
  return pick([
    `${hunter} a démasqué ${prop}, ${un} très suspect${d.un === 'une' || d.un === 'des' ? 'e' : ''}.`.replace('des brosses à dents très suspecte', 'des brosses à dents très suspectes'),
    `${prop} jouait ${un}. Le public n’y a pas cru.`,
    `${hunter} voulait ${un}. C’était ${prop}.`,
    `Fin de carrière pour ${prop} dans le rôle principal : ${d.name.toLowerCase()}.`,
    `${prop} a été rapporté au magasin par ${hunter}.`,
  ]);
}

export interface Stats { survived: number; finds: number; shots: number; missed: number; transforms: number; taunts: number; dist: number; still: number; ko: number; dmg: number; decoys: number }
export const emptyStats = (): Stats => ({ survived: 0, finds: 0, shots: 0, missed: 0, transforms: 0, taunts: 0, dist: 0, still: 0, ko: 0, dmg: 0, decoys: 0 });

/** Un titre ridicule par joueur, attribué à celui qui domine la catégorie. */
export function awards(ps: { id: number; role: Role; st: Stats }[]): Map<number, string> {
  const out = new Map<number, string>();
  const give = (key: keyof Stats, min: number, role: Role | null, text: (v: number) => string) => {
    const best = ps.filter(p => !out.has(p.id) && (!role || p.role === role) && p.st[key] >= min).sort((a, b) => b.st[key] - a.st[key])[0];
    if (best) out.set(best.id, text(Math.round(best.st[key])));
  };
  give('finds', 3, 'hunter', v => `Aspirateur humain : ${v} Bidules trouvés`);
  give('missed', 8, 'hunter', v => `Ennemi juré du mobilier : ${v} objets innocents agressés`);
  give('still', 60, 'prop', v => `Statue vivante : ${v} s sans bouger d’un poil`);
  give('taunts', 4, 'prop', v => `Grande gueule : ${v} provocations`);
  give('transforms', 6, 'prop', v => `Crise d’identité : ${v} transformations`);
  give('decoys', 1, 'hunter', v => `S’est fait avoir par ${v} leurre${v > 1 ? 's' : ''}`);
  give('ko', 1, 'hunter', v => `Petite nature : ${v} évanouissement${v > 1 ? 's' : ''}`);
  give('dist', 250, null, v => `Bougeotte : ${v} longueurs de tasse parcourues`);
  for (const p of ps) if (!out.has(p.id)) out.set(p.id, p.role === 'hunter' ? pick(['A beaucoup regardé les meubles', 'Flair à réviser', 'Était là, a priori']) : pick(['Mobilier correct, sans plus', 'Décoration d’intérieur', 'Meilleur figurant']));
  return out;
}
