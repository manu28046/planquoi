// Scène 3D : ciel, lumière, carte, objets de décor instanciés.
import * as THREE from 'three';
import type { Level } from '../../../shared/race/engine.ts';
import type { MapDef } from '../../../shared/maps/index.ts';
import type { Floor } from '../../../shared/maps/types.ts';
import type { Prim } from '../../../shared/prims.ts';
import type { World } from '../../../shared/world.ts';
import { buildGeometry, glow, gradientMap, ink, inkWorld, toon } from './build.ts';
import { propGeo } from './avatar.ts';
import { Fx3D } from './fx.ts';

const dummy = new THREE.Object3D();
export class Stage {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(62, 1, 0.1, 260); fx: Fx3D;
  private sun = new THREE.DirectionalLight('#fff', 2.6); private hemi = new THREE.HemisphereLight('#fff', '#fff', 1.5); private torch = new THREE.SpotLight('#fff3c4', 0, 34, 0.5, 0.6, 0.9);
  private mapRoot: THREE.Group | null = null; private mapId = ''; private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private inst: { mesh: THREE.InstancedMesh; line: THREE.InstancedMesh; idx: number[] }[] = []; private world: World | null = null; private clouds = new THREE.Group();
  private hl = new THREE.Mesh(new THREE.BufferGeometry(), glow); private tv: THREE.Mesh | null = null; private wobbling = false; private low = false;
  private look = { dark: 0, fog: 0, disco: 0 }; private def!: Pick<MapDef, 'sky'>;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene.fog = new THREE.Fog('#ffffff', 60, 170);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.14;
    const c = this.sun.shadow.camera; c.left = c.bottom = -34; c.right = c.top = 34; c.near = 1; c.far = 130;
    this.scene.add(this.sun, this.sun.target, this.hemi, this.torch, this.torch.target, this.clouds, this.hl); this.hl.visible = false;
    this.skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }, vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'uniform vec3 a; uniform vec3 b; varying float h; void main(){ gl_FragColor = vec4(mix(b, a, smoothstep(-.02,.55,h)),1.);\n#include <colorspace_fragment>\n}' });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(200, 24, 16), this.skyMat); this.scene.add(this.sky);
    this.fx = new Fx3D(this.scene);
    addEventListener('resize', () => this.resize()); this.resize();
  }
  resize() { this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.low ? 1 : 1.75) * [1, 0.8, 0.62, 0.62][this.level]); this.renderer.setSize(innerWidth, innerHeight, false); this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix(); }
  setQuality(low: boolean) { this.low = low; this.level = 0; this.sun.castShadow = !low; this.resize(); }
  private level = 0; private slow = 0;
  /** Sous ~35 images/s pendant 2,5 s, on baisse la résolution par paliers, puis on coupe les ombres. */
  private adapt(dt: number) {
    if (document.hidden || this.level >= 3) return;
    this.slow = dt > 0.028 ? this.slow + dt : Math.max(0, this.slow - dt * 2);
    if (this.slow > 2.5) { this.slow = 0; this.level++; if (this.level === 3) this.sun.castShadow = false; this.resize(); }
  }

  /** Décor d'une épreuve de la Culbute : mêmes matériaux, mais ni sol ni objets. */
  loadRace(l: Level) {
    this.world = null; this.clearDecor(); this.buildMap({ id: 'race:' + l.id, visuals: l.visuals, floors: [], interacts: [], sky: l.sky });
  }
  private clearDecor() { for (const i of this.inst) { this.scene.remove(i.mesh, i.line); i.mesh.dispose(); i.line.dispose(); } this.inst = []; this.hl.visible = false; }
  private buildMap(m: Pick<MapDef, 'id' | 'visuals' | 'floors' | 'interacts' | 'sky'>) {
    this.def = m;
    if (this.mapId !== m.id) {
      if (this.mapRoot) { this.scene.remove(this.mapRoot); this.mapRoot.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); } this.tv = null;
      this.mapId = m.id; this.mapRoot = new THREE.Group(); this.scene.add(this.mapRoot);
      // découpage en dalles : seules celles visibles à l'écran sont dessinées
      const tiles = new Map<string, Prim[]>(); for (const p of m.visuals) { const k = Math.floor(p.x / 20) + ',' + Math.floor(p.z / 20); tiles.set(k, [...(tiles.get(k) ?? []), p]); }
      for (const parts of tiles.values()) { const g = buildGeometry(parts), mesh = new THREE.Mesh(g, toon); mesh.castShadow = mesh.receiveShadow = true; this.mapRoot.add(mesh, new THREE.Mesh(g, inkWorld)); }
      for (const f of m.floors) this.mapRoot.add(floorMesh(f));
      for (const it of m.interacts) if (it.kind === 'tv') { this.tv = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), new THREE.MeshBasicMaterial({ color: '#fff' })); this.tv.position.set(it.x - 0.04, it.y + 0.1, it.z); this.tv.rotation.y = -Math.PI / 2; this.tv.visible = false; this.mapRoot.add(this.tv); }
      this.clouds.clear(); const cg = buildGeometry([{ k: 'sph', x: 0, y: 0, z: 0, w: 16, h: 7, d: 9, c: '#ffffff' }, { k: 'sph', x: 8, y: 0, z: 1, w: 11, h: 5, d: 8, c: '#ffffff' }, { k: 'sph', x: -8, y: 0, z: 0, w: 10, h: 4.4, d: 7, c: '#ffffff' }]);
      for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false })); const a = i * 0.7; c.position.set(Math.cos(a) * 125, 34 + (i * 7) % 22, Math.sin(a) * 125); c.lookAt(0, c.position.y, 0); this.clouds.add(c); }
    }
  }
  load(w: World) {
    this.world = w; this.buildMap(w.map); this.clearDecor();
    const by = new Map<string, number[]>(); w.decor.forEach((d, i) => by.set(d.type, [...(by.get(d.type) ?? []), i]));
    for (const [type, idx] of by) {
      const g = propGeo(type), mesh = new THREE.InstancedMesh(g, toon, idx.length), line = new THREE.InstancedMesh(g, ink, idx.length);
      mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = line.frustumCulled = false; this.inst.push({ mesh, line, idx }); this.scene.add(mesh, line);
    }
    this.place(0, 0);
  }
  private place(t: number, amp: number) {
    for (const it of this.inst) {
      it.idx.forEach((di, i) => { const d = this.world!.decor[di], k = Math.abs(Math.sin(t * 7 + di)) * amp; dummy.position.set(d.x, d.y + k * 0.9, d.z); dummy.rotation.set(0, d.yaw, amp * Math.sin(t * 7 + di) * 0.15); dummy.scale.set(1, 1 + (k - amp * 0.3) * 0.3, 1); dummy.updateMatrix(); it.mesh.setMatrixAt(i, dummy.matrix); it.line.setMatrixAt(i, dummy.matrix); });
      it.mesh.instanceMatrix.needsUpdate = it.line.instanceMatrix.needsUpdate = true;
    }
  }
  highlight(i: number) { const d = i >= 0 ? this.world?.decor[i] : null; this.hl.visible = !!d; if (d) { this.hl.geometry = propGeo(d.type); this.hl.position.set(d.x, d.y, d.z); this.hl.rotation.y = d.yaw; } }
  highlightItem(id: string) { const d = this.world!.map.items.find(q => q.id === id)!; this.hl.visible = true; this.hl.geometry = propGeo(id); this.hl.position.set(d.x, d.y, d.z); this.hl.rotation.y = 0; }

  /** Ambiance : événement en cours, position suivie par les ombres et la lampe torche. */
  ambience(dt: number, t: number, focus: THREE.Vector3, ev: string | null, tvOn: boolean) {
    const S = this.def.sky, L = this.look, k = Math.min(1, dt * 3), to = (v: number, w: number) => v + (w - v) * k;
    L.dark = to(L.dark, ev === 'dark' ? 1 : 0); L.fog = to(L.fog, ev === 'fog' ? 1 : 0); L.disco = to(L.disco, ev === 'disco' ? 1 : 0);
    const day = 1 - L.dark * 0.93, hue = new THREE.Color().setHSL((t * 0.35) % 1, 0.9, 0.6);
    this.sun.color.set(S.sun).lerp(hue, L.disco); this.sun.intensity = 2.6 * day * (1 - L.fog * 0.6);
    this.hemi.color.set('#dff1ff').lerp(new THREE.Color().setHSL((t * 0.35 + 0.5) % 1, 1, 0.55), L.disco * 0.95); this.hemi.groundColor.set(S.ground); this.hemi.intensity = 1.7 * (1 - L.dark * 0.86);
    const night = new THREE.Color('#141032'), u = this.skyMat.uniforms, fog = this.scene.fog as THREE.Fog;
    u.a.value.set(S.top).lerp(night, L.dark); u.b.value.set(S.bottom).lerp(night, L.dark * 0.9);
    const fogC = new THREE.Color('#e9f2ee'); u.a.value.lerp(fogC, L.fog); u.b.value.lerp(fogC, L.fog);
    fog.color.set(S.fog).lerp(night, L.dark).lerp(fogC, L.fog); fog.near = 70 - L.fog * 69; fog.far = 190 - L.fog * 176;
    this.clouds.visible = L.fog < 0.3 && L.dark < 0.5; this.clouds.rotation.y = t * 0.004;
    // ombres calées sur une grille pour éviter qu'elles ne tremblent
    const fx = Math.round(focus.x / 2) * 2, fz = Math.round(focus.z / 2) * 2; this.sun.target.position.set(fx, 0, fz); this.sun.position.set(fx + 17, 52, fz + 25);
    this.torch.intensity = L.dark * 60; this.torch.position.copy(focus).add(new THREE.Vector3(0, 1, 0)); const dir = new THREE.Vector3(); this.camera.getWorldDirection(dir); this.torch.target.position.copy(this.torch.position).addScaledVector(dir, 8);
    if (this.tv) { this.tv.visible = tvOn; if (tvOn) (this.tv.material as THREE.MeshBasicMaterial).color.setHSL(Math.floor(t * 3) * 0.17 % 1, 0.8, 0.65); }
    if (ev === 'bounce') { this.wobbling = true; this.place(t, 1); } else if (this.wobbling) { this.wobbling = false; this.place(0, 0); }
    if (ev === 'ducks' && Math.random() < dt * 9) this.fx.duck(focus.x + (Math.random() - 0.5) * 34, focus.z + (Math.random() - 0.5) * 34);
    this.sky.position.copy(this.camera.position);
    this.fx.update(dt); this.adapt(dt);
  }
  render() { this.renderer.render(this.scene, this.camera); }
}

/** Sols : petites textures dessinées à la volée, aucun fichier image à charger. */
function floorMesh(f: Floor) {
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d')!;
  const fill = (c: string, x = 0, y = 0, w = S, h = S) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  fill(f.a);
  if (f.tex === 'tile') { fill(f.b, 0, 0, 128, 128); fill(f.b, 128, 128, 128, 128); g.strokeStyle = '#00000018'; g.lineWidth = 5; g.strokeRect(0, 0, 128, 128); g.strokeRect(128, 128, 128, 128); }
  if (f.tex === 'bath') { g.fillStyle = f.b; for (const [x, y] of [[0, 0], [128, 128], [256, 0], [0, 256], [256, 256]]) { g.beginPath(); g.moveTo(x - 34, y); g.lineTo(x, y - 34); g.lineTo(x + 34, y); g.lineTo(x, y + 34); g.fill(); } g.strokeStyle = '#7fbfd2'; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); }
  if (f.tex === 'wood') for (let i = 0; i < 4; i++) { if (i % 2) fill(f.b, 0, i * 64, S, 64); fill('#7a4a2a66', 0, i * 64, S, 4); fill('#7a4a2a66', (i * 97) % S, i * 64, 4, 64); g.strokeStyle = '#7a4a2a22'; g.lineWidth = 3; for (let j = 0; j < 3; j++) { const y = i * 64 + 14 + j * 17; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + 7, 160, y - 7, 256, y); g.stroke(); } }
  if (f.tex === 'carpet') for (let i = 0; i < 500; i++) fill(i % 3 ? f.b : '#ffffff2a', rnd() * S, rnd() * S, 6, 3);
  if (f.tex === 'grass') { fill(f.b, 0, 0, 128, S); for (let i = 0; i < 160; i++) { g.strokeStyle = i % 2 ? '#a6e26d' : '#69b33e'; g.lineWidth = 3; const x = rnd() * S, y = rnd() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y - 10); g.stroke(); } }
  if (f.tex === 'stone') { g.strokeStyle = f.b; g.lineWidth = 8; g.strokeRect(0, 0, 150, 120); g.strokeRect(150, 0, 106, 120); g.strokeRect(-60, 120, 150, 136); g.strokeRect(90, 120, 166, 136); }
  if (f.tex === 'rug') { fill(f.b, 14, 14, S - 28, S - 28); fill(f.a, 26, 26, S - 52, S - 52); g.strokeStyle = f.b; g.lineWidth = 10; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(128, 128, 18 + i * 20, 0, 7); g.stroke(); } }
  if (f.tex === 'road') { fill(f.b); g.strokeStyle = f.a; g.lineWidth = 46; g.beginPath(); g.roundRect(44, 44, 168, 168, 50); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.setLineDash([16, 14]); g.beginPath(); g.roundRect(44, 44, 168, 168, 50); g.stroke(); }
  const tx = new THREE.CanvasTexture(cv), w = f.x1 - f.x0, d = f.z1 - f.z0, once = f.tex === 'rug' || f.tex === 'road';
  tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (!once) tx.repeat.set(w / f.scale, d / f.scale);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshToonMaterial({ map: tx, gradientMap, polygonOffset: true, polygonOffsetFactor: -f.y * 20 })); m.rotation.x = -Math.PI / 2; m.position.set((f.x0 + f.x1) / 2, f.y, (f.z0 + f.z1) / 2); m.receiveShadow = true; return m;
}
