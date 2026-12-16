// Formes élémentaires : décor et objets sont décrits en données, puis fusionnés en maillages par le client.
// x,z = centre ; y = bas de la forme ; w,h,d = dimensions ; rotations en radians autour du centre.
export interface Prim {
  k: 'box' | 'cyl' | 'sph' | 'cone' | 'torus';
  x: number; y: number; z: number; w: number; h: number; d: number; c: string;
  /** arrondi des boîtes */ r?: number; /** rayon du haut / rayon du bas pour un cylindre */ t?: number;
  rx?: number; ry?: number; rz?: number;
}
type O = Partial<Pick<Prim, 'r' | 't' | 'rx' | 'ry' | 'rz'>>;
const mk = (k: Prim['k']) => (x: number, y: number, z: number, w: number, h: number, d: number, c: string, o: O = {}): Prim => ({ k, x, y, z, w, h, d, c, ...o });
export const box = mk('box'), cyl = mk('cyl'), sph = mk('sph'), cone = mk('cone'), torus = mk('torus');
