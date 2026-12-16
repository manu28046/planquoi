// Petit outil pour écrire une carte : chaque meuble crée à la fois sa collision et son dessin.
import type { Box } from '../physics.ts';
import { box as pbox, type Prim } from '../prims.ts';
import { PROPS } from '../props.ts';
import type { Item } from './types.ts';

/** Hauteur des murs invisibles qui ferment la carte. */
export const SKY = 60;
interface Opt { r?: number; bounce?: boolean; hidden?: boolean }
export class Builder {
  items: Item[] = []; private fixed = new Set<Box | Prim>(); private used = new Map<Box | Prim, number>();
  constructor(private mapId: string) {}
  /** Déclare un meuble : tout ce dont le centre est dans la zone (et le bas entre y0 et y1) en fait partie. Déclarer les petits avant les grands. */
  item(name: string, un: string, x0: number, x1: number, z0: number, z1: number, y0 = -1, y1 = 99) {
    const In = (x: number, y: number, z: number) => x >= x0 && x <= x1 && z >= z0 && z <= z1 && y >= y0 && y <= y1, free = (o: Box | Prim) => !this.fixed.has(o) && !this.used.has(o);
    const S = this.solids.filter(b => free(b) && In((b.x0 + b.x1) / 2, b.y0, (b.z0 + b.z1) / 2)), V = this.visuals.filter(p => free(p) && In(p.x, p.y, p.z));
    if (!S.length || !V.length) throw new Error(`${this.mapId} : meuble introuvable « ${name} » (${x0}, ${z0})`);
    return this.register(name, un, S, V);
  }
  private register(name: string, un: string, S: Box[], V: Prim[]) {
    const lo = (k: 'x0' | 'y0' | 'z0') => Math.min(...S.map(b => b[k])), hi = (k: 'x1' | 'y1' | 'z1') => Math.max(...S.map(b => b[k]));
    const b = { x0: lo('x0'), x1: hi('x1'), y0: lo('y0'), y1: hi('y1'), z0: lo('z0'), z1: hi('z1') }, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, y = b.y0, n = this.items.length, id = `${this.mapId}:${n}`;
    const w = b.x1 - b.x0, d = b.z1 - b.z0, h = b.y1 - b.y0;
    for (const o of [...S, ...V]) this.used.set(o, n);
    this.items.push({ id, name, x, y, z, box: b });
    PROPS[id] = { id, name, un, r: Math.min(2.1, Math.max(0.42, Math.min(w, d) * 0.425)), h: Math.min(7, Math.max(0.5, h)), hp: Math.round(Math.min(170, 90 + w * d * h * 0.6)), vh: h, vw: Math.max(w, d),
      parts: V.map(p => ({ ...p, x: p.x - x, y: p.y - y, z: p.z - z })), hit: S.map(s => ({ x0: s.x0 - x, x1: s.x1 - x, y0: s.y0 - y, y1: s.y1 - y, z0: s.z0 - z, z1: s.z1 - z })) };
    return this;
  }
  /** Termine la carte : tout bloc visible oublié devient un meuble à part entière. `ground` = nombre de sols ajoutés devant la liste. */
  finish(ground = 1) {
    for (const b of this.solids) if (!this.fixed.has(b) && !this.used.has(b)) {
      const V = this.visuals.filter(p => !this.fixed.has(p) && !this.used.has(p) && Math.abs(p.x - (b.x0 + b.x1) / 2) < 0.01 && Math.abs(p.z - (b.z0 + b.z1) / 2) < 0.01 && p.y >= b.y0 - 0.01 && p.y <= b.y1);
      if (V.length) this.register('Bloc', 'un', [b], V);
    }
    return { items: this.items, itemOf: [...Array<number>(ground).fill(-1), ...this.solids.map(b => this.used.get(b) ?? -1)] };
  }
  /** Retient que tout ce qui a été ajouté depuis (s, v) est un mur. */
  private fix(s: number, v: number) { for (const o of [...this.solids.slice(s), ...this.visuals.slice(v)]) this.fixed.add(o); return this; }
  /** devant chaque porte, rien ne doit apparaître */ clear: { x0: number; z0: number; x1: number; z1: number }[] = [];
  solids: Box[] = []; visuals: Prim[] = [];
  /** Bloc solide centré en x,z, posé à la hauteur y. */
  block(x: number, y: number, z: number, w: number, h: number, d: number, c: string, o: Opt = {}) {
    this.solids.push({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2, bounce: o.bounce });
    if (!o.hidden) this.visuals.push(pbox(x, y, z, w, h, d, c, { r: o.r ?? 0.12 }));
    return this;
  }
  draw(...p: Prim[]) { this.visuals.push(...p); return this; }
  /** Plateau sur quatre pieds. top = hauteur du dessus. */
  table(x: number, z: number, w: number, d: number, top: number, c: string, leg: string, th = 0.6) {
    this.block(x, top - th, z, w, th, d, c, { r: 0.2 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.block(x + sx * (w / 2 - 0.6), 0, z + sz * (d / 2 - 0.6), 0.7, top - th, 0.7, leg);
    return this;
  }
  chair(x: number, z: number, dir: 1 | -1, c: string, leg: string, seat = 3.4) {
    this.table(x, z, 3.6, 3.6, seat, c, leg, 0.5);
    this.block(x, seat, z + dir * 1.55, 3.6, 3.6, 0.5, c, { r: 0.2 });
    return this;
  }
  /** Quatre cartons en colimaçon (1,6 → 6,4) : l'escalier de poche pour atteindre les étagères. near = côté z où se trouve l'étagère. */
  crates(x: number, z: number, near: 1 | -1, n = 4, cols = ['#d9a566', '#e9bd83']) {
    ([[-1, -near], [1, -near], [1, near], [-1, near]] as const).slice(0, n).forEach(([a, c], i) => this.block(x + a * 1.1, 0, z + c * 1.1, 2.16, 1.6 * (i + 1), 2.16, cols[i % cols.length], { r: 0.08 }));
    return this;
  }
  /** Clôture invisible (haute) autour d'une carte en plein air. */
  fence(x0: number, z0: number, x1: number, z1: number, north = true) {
    const s0 = this.solids.length, v0 = this.visuals.length, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0 + 2, D = z1 - z0 + 2;
    for (const [x, z, w, d] of [...(north ? [[cx, z0 - 0.5, W, 1]] : []), [cx, z1 + 0.5, W, 1], [x0 - 0.5, cz, 1, D], [x1 + 0.5, cz, 1, D]]) this.block(x, 0, z, w, SKY, d, '#fff', { hidden: true });
    return this.fix(s0, v0);
  }
  /** Pente : petites marches montées sans sauter, habillées d'une planche. */
  ramp(x0: number, x1: number, z: number, d: number, y0: number, y1: number, c: string) {
    const n = Math.ceil(Math.abs(y1 - y0) / 0.35), w = (x1 - x0) / n, L = Math.hypot(x1 - x0, y1 - y0);
    for (let i = 0; i < n; i++) { const y = y0 + ((y1 - y0) * (i + 0.5)) / n; this.block(x0 + w * (i + 0.5), Math.max(0, y - 0.5), z, Math.abs(w), Math.min(0.5, y), d, c, { hidden: true }); }
    return this.draw(pbox((x0 + x1) / 2, (y0 + y1) / 2 - 0.35, z, L, 0.3, d, c, { r: 0.1, rz: Math.atan2(y1 - y0, x1 - x0) }));
  }
  /** Mur le long de x (axis 'x') ou de z, avec ouvertures. ca / cb = couleur de chaque face. */
  wall(axis: 'x' | 'z', at: number, from: number, to: number, H: number, ca: string, cb: string, gaps: { at: number; w: number; h: number }[] = [], trim = '#fff6e3') {
    const T = 0.8, s0 = this.solids.length, v0 = this.visuals.length;
    const seg = (a: number, b: number, y: number, h: number) => {
      if (b - a < 0.01 || h <= 0) return;
      const c = (a + b) / 2, L = b - a;
      if (axis === 'x') {
        this.block(c, y, at, L, h, T, ca, { hidden: true });
        this.draw(pbox(c, y, at - T / 4, L, h, T / 2, ca, { r: 0 }), pbox(c, y, at + T / 4, L, h, T / 2, cb, { r: 0 }));
        if (y === 0) this.draw(pbox(c, 0, at, L, 0.7, T + 0.24, trim, { r: 0.05 }));
        if (y + h === H) this.draw(pbox(c, H, at, L, 0.35, T + 0.2, trim, { r: 0.1 }));
      } else {
        this.block(at, y, c, T, h, L, ca, { hidden: true });
        this.draw(pbox(at - T / 4, y, c, T / 2, h, L, ca, { r: 0 }), pbox(at + T / 4, y, c, T / 2, h, L, cb, { r: 0 }));
        if (y === 0) this.draw(pbox(at, 0, c, T + 0.24, 0.7, L, trim, { r: 0.05 }));
        if (y + h === H) this.draw(pbox(at, H, c, T + 0.2, 0.35, L, trim, { r: 0.1 }));
      }
    };
    // mur invisible au-dessus du mur : impossible de marcher dessus ou de passer par-dessus
    if (axis === 'x') this.block((from + to) / 2, H, at, to - from, SKY - H, T, ca, { hidden: true }); else this.block(at, H, (from + to) / 2, T, SKY - H, to - from, ca, { hidden: true });
    for (const g of gaps) { const w = g.w / 2 + 0.4; this.clear.push(axis === 'x' ? { x0: g.at - w, x1: g.at + w, z0: at - 3, z1: at + 3 } : { x0: at - 3, x1: at + 3, z0: g.at - w, z1: g.at + w }); }
    let p = from;
    for (const g of [...gaps].sort((a, b) => a.at - b.at)) {
      const a = g.at - g.w / 2, b = g.at + g.w / 2;
      seg(p, a, 0, H); seg(a, b, g.h, H - g.h);
      for (const e of [a, b]) this.draw(axis === 'x' ? pbox(e, 0, at, 0.4, g.h, T + 0.4, trim, { r: 0.08 }) : pbox(at, 0, e, T + 0.4, g.h, 0.4, trim, { r: 0.08 }));
      this.draw(axis === 'x' ? pbox(g.at, g.h, at, g.w + 0.4, 0.4, T + 0.4, trim, { r: 0.08 }) : pbox(at, g.h, g.at, T + 0.4, 0.4, g.w + 0.4, trim, { r: 0.08 }));
      p = b;
    }
    seg(p, to, 0, H);
    return this.fix(s0, v0);
  }
}
