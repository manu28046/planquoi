// Registre des cartes. Ajouter une carte = créer un fichier comme maison.ts et l'inscrire ici.
import type { MapDef } from './types.ts';
import { maison } from './maison.ts';
import { supermarche } from './supermarche.ts';
import { ecole } from './ecole.ts';
import { parc } from './parc.ts';
import { labo } from './labo.ts';
import { ferme } from './ferme.ts';
import { pirate } from './pirate.ts';
export const MAPS: MapDef[] = [maison, supermarche, ecole, parc, labo, ferme, pirate];
export const mapById = (id: string) => MAPS.find(m => m.id === id) ?? MAPS[0];
export type { MapDef } from './types.ts';
