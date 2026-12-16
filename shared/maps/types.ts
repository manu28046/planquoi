import type { Box } from '../physics.ts';
import type { Prim } from '../prims.ts';

/** Sol texturé (dessiné par le client). */
export interface Floor { x0: number; z0: number; x1: number; z1: number; y: number; tex: 'tile' | 'wood' | 'carpet' | 'bath' | 'grass' | 'stone' | 'road' | 'rug'; a: string; b: string; scale: number }
/** Zone où des objets apparaissent au hasard à chaque manche. */
export interface Zone { name: string; x0: number; z0: number; x1: number; z1: number; /** hauteur de la surface */ y: number; n: number; types: string[]; maxH?: number }
export interface Interact { name: string; kind: 'tv' | 'radio' | 'flush' | 'blender'; x: number; y: number; z: number }

export interface MapDef {
  id: string; name: string; tagline: string;
  /** part des emplacements occupés à chaque manche : plus bas = moins d'objets */ density: number;
  bounds: Box;
  solids: Box[]; visuals: Prim[]; floors: Floor[]; zones: Zone[]; interacts: Interact[];
  /** zones qui doivent rester dégagées (portes, départs) */ clear: { x0: number; z0: number; x1: number; z1: number }[];
  propSpawns: [number, number, number][]; hunterSpawn: [number, number, number];
  rooms: { name: string; x0: number; z0: number; x1: number; z1: number }[];
  sky: { top: string; bottom: string; fog: string; sun: string; ground: string };
  /** (maison seulement) position de la vitrine du menu : personnage + caméra */ stage?: { x: number; y: number; z: number; cam: [number, number, number] };
}
