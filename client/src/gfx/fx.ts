// Particules et textes volants. Un seul maillage instancié pour toutes les particules.
import * as THREE from 'three';
import { sph } from '../../../shared/prims.ts';
import { buildGeometry, toonMesh } from './build.ts';
import { propGeo } from './avatar.ts';

const MAX = 420, o = new THREE.Object3D(), col = new THREE.Color();
interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; s: number; g: number; life: number; max: number; c: string; rot: number; flat: boolean; grow: number }
const CONF = ['#ff5a3c', '#ffc531', '#3ecfa4', '#4aa8ff', '#ff8fc0', '#b07cff'];

export class Fx3D {
  private ps: P[] = []; private puffs: THREE.InstancedMesh; private conf: THREE.InstancedMesh;
  private sprites: { s: THREE.Sprite; t: number; max: number; up: number }[] = []; private darts: { g: THREE.Group; t: number; from: THREE.Vector3; to: THREE.Vector3; d: number }[] = []; private ducks: { g: THREE.Group; v: number }[] = [];
  private rings: { m: THREE.Mesh; t: number; r: number }[] = []; private tex = new Map<string, THREE.Texture>();
  private dartGeo = buildGeometry([{ k: 'cyl', x: 0, y: 0, z: -0.3, w: 0.07, h: 0.5, d: 0.07, c: '#f0cb82', rx: Math.PI / 2 }, { k: 'cyl', x: 0, y: 0.13, z: 0, w: 0.3, h: 0.16, d: 0.3, c: '#ff5a3c', rx: Math.PI / 2, t: 1.4 }]);
  constructor(private scene: THREE.Scene) {
    const g = buildGeometry([sph(0, -0.5, 0, 1, 1, 1, '#ffffff')]);
    this.puffs = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85 }), MAX);
    this.conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.6), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), MAX);
    for (const m of [this.puffs, this.conf]) { m.count = 0; m.frustumCulled = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); scene.add(m); }
  }
  private add(p: Partial<P> & { x: number; y: number; z: number; c: string }) { if (this.ps.length < MAX) this.ps.push({ vx: 0, vy: 0, vz: 0, s: 0.2, g: 0, life: 0.6, max: p.life ?? 0.6, rot: Math.random() * 6, flat: false, grow: 0, ...p }); }
  poof(x: number, y: number, z: number, c = '#ffffff', n = 14, size = 0.5) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 1 + Math.random() * 3; this.add({ x, y: y + 0.4, z, vx: Math.cos(a) * v, vy: Math.random() * 2.5, vz: Math.sin(a) * v, s: size * (0.5 + Math.random() * 0.7), life: 0.4 + Math.random() * 0.3, c, grow: -1 }); } }
  confetti(x: number, y: number, z: number, n = 70, pow = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (1 + Math.random() * 5) * pow; this.add({ x, y: y + 0.5, z, vx: Math.cos(a) * v, vy: (4 + Math.random() * 7) * pow, vz: Math.sin(a) * v, s: 0.22, g: 11, life: 1.2 + Math.random(), c: CONF[i % 6], flat: true }); } }
  trail(x: number, y: number, z: number) { this.add({ x: x + (Math.random() - 0.5) * 0.3, y: y + 0.25, z: z + (Math.random() - 0.5) * 0.3, vy: 0.7, s: 0.3, life: 0.7, c: '#a9d65a', grow: 1.4 }); }
  ring(x: number, y: number, z: number, r: number, c: string) { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40), new THREE.MeshBasicMaterial({ color: c, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.15, z); this.scene.add(m); this.rings.push({ m, t: 0, r }); }
  shot(from: THREE.Vector3, to: THREE.Vector3, stick: boolean) { const g = toonMesh(this.dartGeo); g.position.copy(from); g.lookAt(to); this.scene.add(g); const d = Math.max(0.04, from.distanceTo(to) / 90); this.darts.push({ g, t: 0, from, to, d }); if (!stick) this.poof(to.x, to.y - 0.4, to.z, '#fff6e3', 5, 0.25); }
  text(t: string, x: number, y: number, z: number, c = '#ffc531', size = 1, occlude = true) {
    const key = t + c; let tx = this.tex.get(key);
    if (!tx) { const cv = document.createElement('canvas'), g = cv.getContext('2d')!; g.font = '64px "Bagel Fat One"'; cv.width = Math.ceil(g.measureText(t).width) + 40; cv.height = 96; g.font = '64px "Bagel Fat One"'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = '#2a2140'; g.strokeText(t, cv.width / 2, 50); g.fillStyle = c; g.fillText(t, cv.width / 2, 50); tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; this.tex.set(key, tx); }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: occlude })); const im = tx.image as HTMLCanvasElement; s.scale.set((im.width / im.height) * size, size, 1); s.position.set(x, y, z); this.scene.add(s); this.sprites.push({ s, t: 0, max: 1.3, up: 1.1 });
  }
  duck(x: number, z: number) { const g = toonMesh(propGeo('duck')); g.position.set(x, 22, z); g.rotation.set(Math.random() * 3, Math.random() * 6, 0); this.scene.add(g); this.ducks.push({ g, v: 0 }); }

  update(dt: number) {
    let a = 0, b = 0;
    this.ps = this.ps.filter(p => (p.life -= dt) > 0);
    for (const p of this.ps) {
      p.vy -= p.g * dt; if (p.flat) { p.vx *= 1 - dt * 1.5; p.vz *= 1 - dt * 1.5; p.vy = Math.max(p.vy, -3); p.rot += dt * 8; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const k = p.life / p.max;
      o.position.set(p.x, p.y, p.z); o.rotation.set(p.flat ? p.rot : 0, p.rot, p.flat ? p.rot * 0.7 : 0); o.scale.setScalar(p.s * (p.flat ? Math.min(1, k * 4) : p.grow > 0 ? (1 + (1 - k) * p.grow) * Math.min(1, k * 2) : Math.sqrt(k))); o.updateMatrix();
      const m = p.flat ? this.conf : this.puffs, i = p.flat ? a++ : b++; m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.set(p.c));
    }
    this.conf.count = a; this.puffs.count = b; for (const m of [this.conf, this.puffs]) { m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }
    this.sprites = this.sprites.filter(q => { q.t += dt; q.s.position.y += q.up * dt; q.s.material.opacity = Math.min(1, (q.max - q.t) * 3); if (q.t < q.max) return true; this.scene.remove(q.s); q.s.material.dispose(); return false; });
    this.darts = this.darts.filter(q => { q.t += dt; q.g.position.lerpVectors(q.from, q.to, Math.min(1, q.t / q.d)); if (q.t > q.d) q.g.rotation.z = Math.sin(q.t * 40) * Math.max(0, 0.4 - q.t); if (q.t < q.d + 2) return true; this.scene.remove(q.g); return false; });
    this.ducks = this.ducks.filter(q => { q.v += 12 * dt; q.g.position.y -= q.v * dt; q.g.rotation.x += dt * 2; if (q.g.position.y > 0.2) return true; this.poof(q.g.position.x, 0, q.g.position.z, '#ffc531', 6, 0.35); this.scene.remove(q.g); return false; });
    this.rings = this.rings.filter(q => { q.t += dt * 1.6; q.m.scale.setScalar(0.2 + q.r * q.t); (q.m.material as THREE.MeshBasicMaterial).opacity = 1 - q.t; if (q.t < 1) return true; this.scene.remove(q.m); q.m.geometry.dispose(); return false; });
  }
}
