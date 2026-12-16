// Registre des cartes. Ajouter une carte = créer un fichier comme maison.ts et l'inscrire ici.
import type { MapDef } from './types.ts';
import { maison } from './maison.ts';
export const MAPS: MapDef[] = [maison];
export const mapById = (id: string) => MAPS.find(m => m.id === id) ?? MAPS[0];
export type { MapDef } from './types.ts';
