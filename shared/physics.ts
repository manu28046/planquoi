// Physique minimale partagée : des boîtes alignées sur les axes (AABB), rien d'autre.
// Le client l'utilise pour se déplacer, le serveur pour vérifier les déplacements et les tirs.

export interface Box { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number; /** surface rebondissante (lit, canapé) */ bounce?: boolean; /** savon : presque aucune adhérence */ slip?: boolean; /** tapis roulant [vx, vz] */ belt?: [number, number] }
export interface Body { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; h: number; ground: boolean; bounced?: boolean; /** bloc sous les pieds */ on?: Box | null }

const STEP_UP = 0.45; // hauteur franchie sans sauter

export function hits(b: Box, x: number, y: number, z: number, r: number, h: number): boolean {
  return x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && y + h > b.y0 && y < b.y1;
}

export function fits(boxes: Box[], x: number, y: number, z: number, r: number, h: number): boolean {
  for (const b of boxes) if (hits(b, x, y, z, r, h)) return false;
  return true;
}

/** Avance un corps d'un pas de temps (dt <= 1/30 s conseillé). */
export function stepBody(p: Body, boxes: Box[], dt: number, gravity: number): void {
  depenetrate(p, boxes);
  const wasGround = p.ground;
  p.bounced = false;
  moveAxis(p, boxes, 'x', p.vx * dt, wasGround);
  moveAxis(p, boxes, 'z', p.vz * dt, wasGround);

  p.vy = Math.max(p.vy - gravity * dt, -30);
  const y0 = p.y;
  p.y += p.vy * dt;
  p.ground = false; p.on = null;
  for (const b of boxes) {
    if (!hits(b, p.x, p.y, p.z, p.r, p.h)) continue;
    if (p.vy <= 0 && b.y1 - p.y > 0.8) continue; // coincé dans un bloc : depenetrate s'en charge, on ne grimpe pas dessus
    if (p.vy <= 0) {
      p.y = b.y1;
      if (b.bounce && p.vy < -5) { p.vy = Math.min(-p.vy * 1.12, 12.5); p.bounced = true; }
      else { p.vy = 0; p.ground = true; p.on = b; }
    } else { p.y = Math.max(y0, b.y0 - p.h - 1e-4); p.vy = 0; }
  }
}

/**
 * Si le corps chevauche déjà un bloc (arrondi réseau, changement de taille), on le ressort par le côté le plus proche.
 * Sans cela, moveAxis le renverrait à l'autre bout du bloc : un mur de 80 unités expulsait le joueur hors de la carte.
 */
function depenetrate(p: Body, boxes: Box[]) {
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const b of boxes) {
      if (!hits(b, p.x, p.y, p.z, p.r, p.h)) continue;
      const outs: [number, 'x' | 'y' | 'z', number][] = [[p.x + p.r - b.x0, 'x', -1], [b.x1 - p.x + p.r, 'x', 1], [p.z + p.r - b.z0, 'z', -1], [b.z1 - p.z + p.r, 'z', 1], [b.y1 - p.y, 'y', 1], [b.y0 > p.y + 0.05 ? p.y + p.h - b.y0 : Infinity, 'y', -1]]; // vers le bas seulement si le bloc est au-dessus des pieds
      const [d, ax, s] = outs.reduce((m, o) => (o[0] < m[0] ? o : m));
      p[ax] += s * (d + 1e-4); moved = true;
    }
    if (!moved) return;
  }
}

function moveAxis(p: Body, boxes: Box[], ax: 'x' | 'z', d: number, canStep: boolean) {
  if (!d) return;
  const start = p[ax];
  p[ax] += d;
  for (const b of boxes) {
    if (!hits(b, p.x, p.y + 1e-3, p.z, p.r, p.h - 2e-3)) continue;
    const up = b.y1 - p.y;
    if (canStep && up <= STEP_UP && fits(boxes, p.x, b.y1 + 1e-3, p.z, p.r, p.h)) { p.y = b.y1 + 1e-3; continue; }
    const lo = ax === 'x' ? b.x0 : b.z0, hi = ax === 'x' ? b.x1 : b.z1;
    p[ax] = d > 0 ? Math.max(start, lo - p.r - 1e-4) : Math.min(start, hi + p.r + 1e-4); // jamais plus loin en arrière que le départ
    if (ax === 'x') p.vx = 0; else p.vz = 0;
  }
}

/** Cherche la place libre la plus proche (transformation, retour à la taille normale...). */
export function unstick(boxes: Box[], x: number, y: number, z: number, r: number, h: number): { x: number; y: number; z: number } | null {
  if (fits(boxes, x, y + 1e-3, z, r, h)) return { x, y, z };
  for (const up of [0, 0.3, 0.7]) for (const d of r > 1 ? [0.3, 0.6, 1, 1.4, 1.9, 2.4, 3] : [0.15, 0.3, 0.5, 0.75, 1, 1.3]) for (let a = 0; a < 12; a++) {
    const nx = x + Math.cos((a * Math.PI) / 6) * d, nz = z + Math.sin((a * Math.PI) / 6) * d;
    if (fits(boxes, nx, y + up + 1e-3, nz, r, h) && !crosses(boxes, x, y + 0.2, z, nx, nz)) return { x: nx, y: y + up, z: nz };
  }
  return null;
}

/** Vrai si un bloc sépare les deux points : on ne décale jamais un joueur de l'autre côté d'un mur. */
function crosses(boxes: Box[], x: number, y: number, z: number, nx: number, nz: number) {
  const L = Math.hypot(nx - x, nz - z);
  return boxes.some(b => { const t = rayBox(b, x, y, z, (nx - x) / L, 0, (nz - z) / L); return t > 0 && t < L; });
}

/** Distance d'entrée du rayon dans la boîte, ou Infinity. */
export function rayBox(b: Box, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number): number {
  let t0 = 0, t1 = Infinity;
  const o = [ox, oy, oz], d = [dx, dy, dz], lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo[i] || o[i] > hi[i]) return Infinity; continue; }
    let a = (lo[i] - o[i]) / d[i], c = (hi[i] - o[i]) / d[i];
    if (a > c) [a, c] = [c, a];
    if (a > t0) t0 = a;
    if (c < t1) t1 = c;
    if (t0 > t1) return Infinity;
  }
  return t0;
}

/** De combien un meuble (à sa taille réelle) dépasse des limites de la carte. 0 = entièrement dedans. */
export function overflow(def: { hit?: Box[] }, yaw: number, b: Box, x: number, z: number): number {
  if (!def.hit) return 0;
  const c = Math.cos(yaw), s = Math.sin(yaw); let o = 0;
  for (const q of def.hit) for (const lx of [q.x0, q.x1]) for (const lz of [q.z0, q.z1]) { const X = x + lx * c + lz * s, Z = z - lx * s + lz * c; o = Math.max(o, b.x0 - X, X - b.x1, b.z0 - Z, Z - b.z1); }
  return o;
}
/** Place un meuble géant au plus près du joueur : sans collision, entièrement dans la carte, du même côté des murs. */
export function placeBig(def: { r: number; h: number; hit?: Box[] }, boxes: Box[], walls: Box[], bounds: Box, x: number, y: number, z: number): { x: number; y: number; z: number } | null {
  for (let d = 0; d <= 11; d += 0.7) for (let a = 0; a < (d ? 16 : 1); a++) {
    const nx = x + Math.cos((a * Math.PI) / 8) * d, nz = z + Math.sin((a * Math.PI) / 8) * d;
    if (overflow(def, 0, bounds, nx, nz) <= 0 && fits(boxes, nx, y + 1e-3, nz, def.r, def.h) && (!d || !crosses(walls, x, y + 0.2, z, nx, nz))) return { x: nx, y, z: nz };
  }
  return null;
}

/** Rayon contre un déguisement : boîte simple pour un petit objet, boîtes réelles tournées avec lui pour un meuble. */
export function rayForm(def: { r: number; h: number; hit?: Box[] }, x: number, y: number, z: number, yaw: number, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, pad = 0): number {
  if (!def.hit) return rayBox(boxAt(x, y, z, def.r + pad, def.h + pad), ox, oy, oz, dx, dy, dz);
  const c = Math.cos(yaw), s = Math.sin(yaw), px = ox - x, pz = oz - z;
  let t = Infinity;
  for (const b of def.hit) t = Math.min(t, rayBox(b, px * c - pz * s, oy - y, px * s + pz * c, dx * c - dz * s, dy, dx * s + dz * c));
  return t;
}

export function boxAt(x: number, y: number, z: number, r: number, h: number): Box {
  return { x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0: y, y1: y + h };
}
