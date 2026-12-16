// Personnages : un « Bidule » gélatineux aux gros yeux. Les Fouineurs ont en plus un bob d'explorateur et un lance-ventouse.
import * as THREE from 'three';
import { box, cone, cyl, sph, torus, type Prim } from '../../../shared/prims.ts';
import { COLORS } from '../../../shared/rules.ts';
import { PROPS } from '../../../shared/props.ts';
import type { Look, Role } from '../../../shared/protocol.ts';
import { buildGeometry, inkWorld, toon, toonMesh } from './build.ts';

const INK = '#2c3350', W = '#ffffff';
const HAT_PARTS: Prim[][] = [
  [],
  [sph(0, -0.16, 0, 0.74, 0.5, 0.74, '#ff5a3c'), box(0, 0, 0.42, 0.5, 0.06, 0.4, '#c9402c', { r: 0.03 }), sph(0, 0.3, 0, 0.12, 0.08, 0.12, W)],
  [cone(0, 0, 0, 0.5, 0.75, 0.5, '#ff8a3c'), cyl(0, 0.2, 0, 0.4, 0.14, 0.4, W, { t: 0.8 }), box(0, -0.03, 0, 0.66, 0.06, 0.66, '#ff8a3c', { r: 0.03 })],
  [cyl(0, -0.04, 0, 0.56, 0.32, 0.56, W), sph(-0.16, 0.2, 0, 0.42, 0.36, 0.42, W), sph(0.16, 0.2, 0.08, 0.42, 0.36, 0.42, W), sph(0.02, 0.26, -0.14, 0.42, 0.38, 0.42, W)],
  [sph(0, -0.04, 0, 0.95, 0.14, 0.85, W), sph(0.28, -0.05, 0.2, 0.4, 0.12, 0.4, W), sph(0.02, 0, 0.02, 0.36, 0.22, 0.36, '#ffc531')],
  [cyl(0, -0.04, 0, 0.8, 0.07, 0.8, INK), cyl(0, 0, 0, 0.5, 0.58, 0.5, INK, { t: 1.12 }), cyl(0, 0.04, 0, 0.53, 0.12, 0.53, '#ff5a3c', { t: 1.02 })],
  [sph(0, -0.16, 0, 0.72, 0.46, 0.72, '#ffc531'), box(0, -0.14, 0, 0.1, 0.46, 0.74, '#4aa8ff', { r: 0.04 }), cyl(0, 0.28, 0, 0.06, 0.2, 0.06, INK)],
  [cyl(0, -0.04, 0, 0.6, 0.2, 0.6, '#ffc531', { t: 1.1 }), ...[0, 1, 2, 3, 4].map(i => cone(Math.cos(i * 1.257) * 0.27, 0.12, Math.sin(i * 1.257) * 0.27, 0.2, 0.3, 0.2, '#ffc531')), ...[0, 1, 2, 3, 4].map(i => sph(Math.cos(i * 1.257) * 0.27, 0.38, Math.sin(i * 1.257) * 0.27, 0.1, 0.1, 0.1, '#ff5a3c'))],
];
const cache = new Map<string, THREE.BufferGeometry>();
const geo = (k: string, f: () => Prim[]) => { let g = cache.get(k); if (!g) cache.set(k, g = buildGeometry(f())); return g; };
export const propGeo = (type: string) => geo('prop:' + type, () => PROPS[type].parts);

const shade = (c: string, k: number) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
function bodyParts(c: string, face: number): Prim[] {
  const eye = (x: number, y: number, s: number): Prim[] => [sph(x, y, 0.3, s, s * 1.15, 0.18, W), sph(x * 0.85, y + s * 0.3, 0.385, s * 0.5, s * 0.6, 0.08, INK), sph(x * 0.85 + 0.03, y + s * 0.62, 0.43, s * 0.16, s * 0.16, 0.04, W)];
  const f: Prim[] = face === 3 ? [...eye(0, 0.55, 0.38), box(0, 0.4, 0.4, 0.2, 0.05, 0.05, INK, { r: 0.02 })]
    : face === 1 ? [...eye(-0.18, 0.56, 0.32), ...eye(0.17, 0.62, 0.25), sph(0, 0.36, 0.37, 0.14, 0.17, 0.08, INK)]
    : face === 2 ? [...eye(-0.16, 0.56, 0.25), ...eye(0.16, 0.56, 0.25), box(-0.16, 0.72, 0.36, 0.28, 0.12, 0.16, shade(c, 0.85), { r: 0.04 }), box(0.16, 0.72, 0.36, 0.28, 0.12, 0.16, shade(c, 0.85), { r: 0.04 }), box(0, 0.42, 0.4, 0.16, 0.05, 0.05, INK, { r: 0.02 })]
    : [...eye(-0.17, 0.57, 0.27), ...eye(0.17, 0.57, 0.27), sph(0, 0.36, 0.36, 0.28, 0.18, 0.12, INK), sph(0, 0.365, 0.395, 0.16, 0.08, 0.08, '#ff7d8f')];
  return [sph(0, 0.1, 0, 0.84, 0.72, 0.8, c), sph(0, 0.35, 0, 0.72, 0.75, 0.7, c), sph(0, 0.1, 0.16, 0.54, 0.26, 0.5, new THREE.Color(c).lerp(new THREE.Color(W), 0.35).getHexString().replace(/^/, '#')), sph(-0.33, 0.42, 0.3, 0.14, 0.08, 0.08, '#ff9db0'), sph(0.33, 0.42, 0.3, 0.14, 0.08, 0.08, '#ff9db0'), ...f];
}

const HUNTER_HAT: Prim[] = [cyl(0, -0.06, 0, 1.0, 0.08, 1.0, '#e0b76a'), sph(0, -0.2, 0, 0.72, 0.56, 0.7, '#f0cb82'), torus(0, -0.33, 0, 0.74, 0.1, 0.74, '#b0483a', { rx: Math.PI / 2 })];
const GUN: Prim[] = [cyl(0, -0.1, 0.1, 0.2, 0.7, 0.2, '#4aa8ff', { rx: Math.PI / 2 }), box(0, -0.06, -0.16, 0.14, 0.2, 0.24, '#ffc531', { r: 0.05 }), cyl(0, 0.19, 0.46, 0.08, 0.12, 0.08, W, { rx: Math.PI / 2 }), cyl(0, 0.12, 0.6, 0.34, 0.16, 0.34, '#ff5a3c', { rx: Math.PI / 2, t: 1.4 })];

export interface Pose { speed: number; ground: boolean; vy: number; emote: number; emoteT: number; ko: boolean; pitch: number; t: number; dash: boolean }

const seeThrough = toon.clone(); seeThrough.transparent = true; seeThrough.opacity = 0.3; seeThrough.depthWrite = false;

export class Avatar {
  root = new THREE.Group(); form = ''; private key = '';
  private body = new THREE.Group(); private feet: THREE.Group[] = []; private gun: THREE.Group | null = null; private prop: THREE.Group | null = null; private spin: THREE.Group | null = null; private stars: THREE.Group | null = null;
  private squash = 0; private phase = Math.random() * 6; private hurtT = 0;
  constructor() { this.root.add(this.body); }

  set(look: Look, role: Role, form: string) {
    const key = [look.color, look.hat, look.face, role, form].join();
    if (key === this.key) return false;
    const first = !this.key, changed = form !== this.form;
    this.key = key; this.form = form; this.body.clear(); this.feet = []; this.gun = this.prop = this.spin = this.stars = null;
    if (PROPS[form]) { this.prop = toonMesh(propGeo(form), PROPS[form].hit ? inkWorld : undefined); this.body.add(this.prop); }
    else {
      const c = COLORS[look.color];
      this.body.add(toonMesh(geo(`body:${look.color}:${look.face}`, () => bodyParts(c, look.face))));
      for (let i = 0; i < 2; i++) { const f = toonMesh(geo('foot:' + look.color, () => [sph(0, 0, 0.05, 0.3, 0.22, 0.42, shade(c, 0.72))])); this.feet.push(f); this.body.add(f); }
      const hat = role === 'hunter' ? HUNTER_HAT : HAT_PARTS[look.hat];
      if (hat?.length) { const h = toonMesh(geo(role === 'hunter' ? 'hhat' : 'hat:' + look.hat, () => hat)); h.position.y = 1.06; h.rotation.z = 0.06; this.body.add(h); if (look.hat === 6 && role !== 'hunter') { this.spin = toonMesh(geo('helice', () => [box(0, 0, 0, 0.8, 0.05, 0.14, '#ff5a3c', { r: 0.02 }), box(0, 0.001, 0, 0.14, 0.05, 0.8, '#4aa8ff', { r: 0.02 })])); this.spin.position.y = 0.46; h.add(this.spin); } }
      if (role === 'hunter') { this.gun = toonMesh(geo('gun', () => GUN)); this.gun.position.set(-0.46, 0.5, 0.18); this.body.add(this.gun); }
      this.stars = new THREE.Group(); for (let i = 0; i < 4; i++) { const s = toonMesh(geo('star', () => [sph(0, 0, 0, 0.16, 0.16, 0.16, '#ffc531')])); s.position.set(Math.cos(i * 1.57) * 0.5, 0, Math.sin(i * 1.57) * 0.5); this.stars.add(s); } this.stars.position.y = 1.45; this.stars.visible = false; this.root.add(this.stars);
    }
    if (changed && !first) this.squash = 1;
    return changed && !first;
  }
  /** Meuble géant vu de l'intérieur : on le rend translucide pour son propre joueur (les autres le voient normalement). */
  fade(on: boolean) { const m = this.prop?.children[0] as THREE.Mesh | undefined; if (m) m.material = on ? seeThrough : toon; if (this.prop) this.prop.children[1].visible = !on; }
  hurt() { this.hurtT = 1; }
  recoil() { if (this.gun) this.gun.position.z = -0.1; }

  animate(dt: number, p: Pose) {
    const b = this.body; this.phase += dt * Math.min(p.speed, 9) * 2.4; this.squash = Math.max(0, this.squash - dt * 2.8); this.hurtT = Math.max(0, this.hurtT - dt * 2.5);
    let sx = 1, sy = 1, y = 0, rx = 0, rz = 0, ry = 0;
    const moving = p.speed > 0.4;
    if (this.prop) {
      // Un objet immobile est rigoureusement immobile : sinon il se trahirait face au vrai décor.
      if (moving && p.ground) { y = Math.abs(Math.sin(this.phase * 0.9)) * 0.16; rz = Math.sin(this.phase * 0.9) * (PROPS[this.form]?.hit ? 0.03 : 0.13); }
      else if (!p.ground) rx = -0.15;
    } else {
      if (moving && p.ground) { y = Math.abs(Math.sin(this.phase)) * 0.1; rz = Math.sin(this.phase) * 0.1; rx = 0.1; } else if (p.ground) sy = 1 + Math.sin(p.t * 3 + this.phase) * 0.025;
      if (!p.ground) { sy = 1 + Math.min(0.2, Math.abs(p.vy) * 0.02); sx = 1 / Math.sqrt(sy); }
      this.feet.forEach((f, i) => { const s = Math.sin(this.phase + i * Math.PI); f.position.set((i ? 1 : -1) * 0.2, moving && p.ground ? Math.max(0, s) * 0.16 : 0, moving ? Math.cos(this.phase + i * Math.PI) * 0.24 : 0); });
    }
    if (p.dash) { rx += 0.28; rz += Math.sin(p.t * 45) * 0.05; }
    if (p.emoteT > 0) {
      const t = p.t * 1;
      if (p.emote === 0) { y += Math.abs(Math.sin(t * 8)) * 0.3; rz += Math.sin(t * 8) * 0.28; ry += Math.sin(t * 4) * 0.7; }
      if (p.emote === 1) { rz += Math.sin(t * 12) * 0.3; y += 0.05; }
      if (p.emote === 2) { ry += t * 16; y += 0.1; sy *= 1.1; sx *= 0.94; }
      if (p.emote === 3) { sy *= 1 + Math.sin(t * 28) * 0.12; rx -= 0.25; }
    }
    if (this.squash) { const s = this.squash; const k = Math.sin(s * 14) * 0.35 * s; sy *= 1 + k; sx *= 1 - k * 0.6; }
    if (this.hurtT) { rz += Math.sin(this.hurtT * 30) * 0.3 * this.hurtT; y += this.hurtT * 0.15; }
    if (p.ko) { rx = 0; rz = 1.45; y = 0.35; sy = sx = 1; }
    b.position.y = y; b.rotation.set(rx, ry, rz); b.scale.set(sx, sy, sx);
    if (this.spin) this.spin.rotation.y = p.t * (3 + p.speed * 4);
    if (this.stars) { this.stars.visible = p.ko; this.stars.rotation.y = p.t * 4; }
    if (this.gun) { this.gun.rotation.x = -p.pitch; this.gun.position.z += (0.18 - this.gun.position.z) * Math.min(1, dt * 14); }
  }
}
