// LA GRANDE CULBUTE côté joueur : course locale, obstacles, autres coureurs, caméra.
import * as THREE from 'three';
import { levelById } from '../../shared/race/levels.ts';
import { ballPos, dynBoxes, hamPos, hazard, makeWalls, pistOff, platOff, RUN, shift, spinAngle, wallBoxes, waterAt, type Level, type Mover, type Wall } from '../../shared/race/engine.ts';
import { hits, rayBox, stepBody, type Body, type Box } from '../../shared/physics.ts';
import { box, cyl, sph, torus, type Prim } from '../../shared/prims.ts';
import type { Fx, PlayerView, RoomView, Snap } from '../../shared/protocol.ts';
import { Avatar, type Pose } from './gfx/avatar.ts';
import { buildGeometry, ink, inkWorld, toon, toonMesh } from './gfx/build.ts';
import type { Stage } from './gfx/stage.ts';
import { keys } from './input.ts';
import { listen, sfx } from './audio.ts';
import { profile } from './profile.ts';
import type { Net } from './net.ts';

const DELAY = 110, FIX = 1 / 60, INK = '#2c3350', CREAM = '#fff6e3';
interface Ent { av: Avatar; buf: number[][]; pose: Pose; x: number; y: number; z: number; yaw: number; st: number; label: THREE.Sprite | null; name: string; seen: number }
export interface RaceHooks { hint(text: string, kind: 'good' | 'bad' | 'info', ms?: number): void; banner(a: string, b: string, ms?: number): void }

export class RaceGame {
  st: RoomView | null = null; locked = false; pushAt = 0; private level: Level | null = null; private key = ''; private walls: Wall[] = []; private ents = new Map<number, Ent>(); private root = new THREE.Group();
  private moving: { m: Mover; o: THREE.Object3D }[] = []; private wallObj: THREE.Group[] = []; private doorObj: { o: THREE.Group; box: Box; shake: number; fall: number }[] = []; private tileObj: { o: THREE.Group; at: number }[] = []; private pool: THREE.Mesh | null = null;
  private home: [number, number, number] | null = null; // dernière position donnée par le serveur
  private b: Body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: RUN.r, h: RUN.h, ground: true, on: null }; private prev = { x: 0, y: 0, z: 0 }; private corr = -1; private yaw = 0; private pitch = -0.25; private model = Math.PI; private acc = 0; private sendT = 0; private camD = 6;
  private stun = 0; private dive = 0; private immune = 0; private coyote = 0; private jumpBuf = 0; private diveReady = true; private carry: { m?: Mover; b: Box } | null = null; private touchT = 0; private stepT = 0; private shake = 0; private t = 0; private last = performance.now(); private spect = 0; private beep = 9;

  constructor(private stage: Stage, private net: () => Net, private h: RaceHooks) {}
  get me() { return this.st?.players.find(p => p.id === this.st!.you) ?? null; }
  get running() { return !!this.st?.race?.playing.includes(this.st.you); }
  get spectating() { return this.st && !this.running ? this.st.players.find(p => p.id === this.spect)?.name ?? '' : ''; }
  /** secondes depuis le départ (négatif pendant la présentation) */
  clock() { const r = this.st?.race; return r ? (this.net().now() - r.t0) / 1000 : 0; }

  // ───────── Réseau ─────────
  state(v: RoomView) {
    this.st = v; const r = v.race!, key = `${r.round}:${r.level}:${r.t0}`;
    if (key !== this.key) { this.key = key; this.build(levelById(r.level), r.seed); this.stun = this.dive = this.immune = 0; this.carry = null; this.acc = 0; if (this.home) this.put(this.home); this.yaw = r.level === 'maree' ? 0 : 0; this.pitch = -0.28; this.beep = 9; this.camD = 6; this.last = performance.now(); }
    r.tiles.forEach(([i, at]) => { if (this.tileObj[i]) this.tileObj[i].at ||= at; }); r.doors.forEach(i => { const d = this.doorObj[i]; if (d && d.fall < 0) d.fall = 0; });
  }
  leave() { if (!this.level) return; for (const e of this.ents.values()) this.drop(e); this.ents.clear(); this.clear(); this.level = null; this.key = ''; this.st = null; }
  pos([x, y, z, n]: [number, number, number, number, boolean]) { this.corr = n; this.home = [x, y, z]; this.put(this.home); this.stun = this.dive = 0; this.carry = null; this.model = Math.PI; }
  private put([x, y, z]: [number, number, number]) { Object.assign(this.b, { x, y, z, vx: 0, vy: 0, vz: 0, ground: true, on: null }); this.prev = { x, y, z }; }
  snap(s: Snap) { for (const [id, x, y, z, yaw, st] of s.p) { const e = this.ent(id); e.buf.push([s.t, x, y, z, yaw, st]); if (e.buf.length > 30) e.buf.shift(); e.seen = s.t; } for (const [id, e] of this.ents) if (s.t - e.seen > 250) { this.drop(e); this.ents.delete(id); } }
  fx(f: Fx) {
    const F = this.stage.fx, mine = (id: number) => id === this.st?.you;
    if (f.k === 'tile') { const q = this.tileObj[f.i]; if (q) q.at ||= f.at; }
    if (f.k === 'door') { const d = this.doorObj[f.i]; if (!d) return; if (f.open) { if (d.fall < 0) d.fall = 0; F.confetti(f.x, f.y + 1.5, f.z, 26, 0.7); sfx.form(f); } else { d.shake = 0.5; sfx.hurt(f); } }
    if (f.k === 'push') { const e = this.ents.get(f.id); if (e) { e.av.hurt(); F.poof(e.x + Math.sin(e.yaw), e.y + 0.2, e.z + Math.cos(e.yaw), CREAM, 6, 0.3); sfx.shot(mine(f.id) ? undefined : e); } if (f.to) { const q = this.ents.get(f.to); if (q) F.text('BOUM !', q.x, q.y + 1.7, q.z, '#ff5a3c', 0.9); } }
    if (f.k === 'knock') { this.knock({ vx: f.vx, vy: f.vy, vz: f.vz }); const by = this.st?.players.find(p => p.id === f.by); if (by) this.h.hint(`${by.name} t’a poussé !`, 'bad', 1800); }
    if (f.k === 'splash') { F.poof(f.x, f.y, f.z, this.level?.pool ?? '#fff', 22, 0.9); F.ring(f.x, f.y + 0.3, f.z, 5, '#ffffff'); F.text('PLOUF !', f.x, f.y + 2.5, f.z, '#7fd4ff', 1.5, false); sfx.toggle('flush', true, mine(f.id) ? undefined : f); if (mine(f.id)) { this.shake = 0.6; this.h.hint(f.out ? 'Tombé ! Clique pour suivre les autres.' : 'Plouf ! Tu repars du dernier point.', 'bad', f.out ? 3500 : 1600); } }
    if (f.k === 'arrive') { const e = this.ents.get(f.id); if (e) F.confetti(e.x, e.y, e.z, 60, 1.1); if (mine(f.id)) { sfx.win(); this.h.banner(f.place === 1 ? 'PREMIER !' : `${f.place}e !`, 'Arrivée franchie. Clique pour suivre les autres.', 2600); } }
    if (f.k === 'check') { sfx.go(); this.h.hint('Point de passage !', 'good', 1400); }
    if (f.k === 'emote') { const e = this.ents.get(f.id); if (e) { e.pose.emote = f.n; e.pose.emoteT = 2.4; } }
  }
  private ent(id: number): Ent { let e = this.ents.get(id); if (!e) { e = { av: new Avatar(), buf: [], pose: { speed: 0, ground: true, vy: 0, emote: 0, emoteT: 0, ko: false, pitch: 0, t: 0, dash: false }, x: 0, y: 0, z: 0, yaw: 0, st: 0, label: null, name: '', seen: 0 }; this.ents.set(id, e); this.stage.scene.add(e.av.root); } return e; }
  private drop(e: Ent) { this.stage.scene.remove(e.av.root); if (e.label) { this.stage.scene.remove(e.label); e.label.material.map?.dispose(); e.label.material.dispose(); } }

  // ───────── Construction de l'épreuve ─────────
  private clear() { this.stage.scene.remove(this.root); this.root.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); this.root = new THREE.Group(); this.moving = []; this.wallObj = []; this.doorObj = []; this.tileObj = []; this.pool = null; }
  private build(l: Level, seed: number) {
    this.clear(); this.level = l; this.walls = makeWalls(l, seed); this.stage.loadRace(l); const R = this.root; this.stage.scene.add(R);
    const obj = (parts: Prim[], big = true) => { const g = toonMesh(buildGeometry(parts, 2), big ? inkWorld : ink); R.add(g); return g; };
    const size = (b: Box) => [b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0] as const;
    for (const m of l.movers) {
      let o: THREE.Object3D;
      if (m.k === 'plat') { const [w, h, d] = size(m.box); o = obj([box(0, 0, 0, w, h, d, m.c, { r: 0.35 }), box(0, h - 0.08, 0, w - 0.8, 0.12, d - 0.8, '#fff1c9', { r: 0.05 }), box(0, h, 0, 1.1, 0.12, 0.9, '#ffd84a', { r: 0.05 })]); }
      else if (m.k === 'pist') { const [w, h, d] = size(m.box); o = obj([box(0, 0, 0, w, h, d, m.c, { r: 0.4 }), box(Math.sign(m.dx) * (w / 2), 0.2, 0, 0.5, h - 0.4, d - 0.4, CREAM, { r: 0.15 }), cyl(-Math.sign(m.dx) * 3.6, h / 2 - 0.4, 0, 0.8, 4, 0.8, INK, { rz: Math.PI / 2 }), sph(Math.sign(m.dx) * (w / 2 + 0.2), h / 2, -0.6, 0.2, 0.5, 0.4, INK), sph(Math.sign(m.dx) * (w / 2 + 0.2), h / 2, 0.6, 0.2, 0.5, 0.4, INK)]); }
      else if (m.k === 'ham') { o = obj([cyl(0, -m.len, 0, 0.3, m.len, 0.3, INK), sph(0, -m.len - m.R, 0, m.R * 2, m.R * 2, m.R * 2, m.c), torus(0, -m.len - m.R, 0, m.R * 2.08, 0.3, m.R * 2.08, CREAM)]); o.position.set(m.x, m.y, m.z); }
      else if (m.k === 'ball') o = obj([sph(0, -m.R, 0, m.R * 2, m.R * 2, m.R * 2, m.c), cyl(0, m.R - 0.12, 0, 0.3, 0.3, 0.3, '#5d7a33'), sph(0.35, m.R - 0.05, 0, 0.9, 0.14, 0.5, '#5fb548'), sph(-0.4, 0, m.R - 0.15, 0.4, 0.5, 0.25, INK), sph(0.4, 0, m.R - 0.15, 0.4, 0.5, 0.25, INK)]);
      else { const P: Prim[] = [cyl(0, 0, 0, 1, m.th * 2.4, 1, INK)]; for (let i = 0; i < m.arms; i++) { const a = (i * Math.PI * 2) / m.arms, c = Math.cos(a), s = Math.sin(a), at = (d: number, len: number, w: number, col: string): Prim => cyl(c * d, m.th - len / 2, s * d, w, len, w, col, { rz: Math.PI / 2, ry: 0 }); if (Math.abs(s) < 0.01) P.push(at(m.L / 2, m.L - 0.8, m.th * 2, m.c), at(m.L - 0.35, 0.9, m.th * 1.3, CREAM)); } o = obj(P); o.position.set(m.x, m.y, m.z); }
      this.moving.push({ m, o });
    }
    for (const d of l.doors) { const [w, h, dp] = size(d.box), g = obj([box(0, 0, 0, w, h, dp, ['#ff8fc0', '#8fd0ff', '#ffd874'][d.row % 3], { r: 0.15 }), box(0, 0.5, 0, w - 0.9, h - 1.2, dp + 0.08, CREAM, { r: 0.1 }), sph(w / 2 - 0.5, h / 2 - 0.2, dp / 2, 0.4, 0.4, 0.4, INK)]); g.position.set((d.box.x0 + d.box.x1) / 2, d.box.y0, (d.box.z0 + d.box.z1) / 2); this.doorObj.push({ o: g, box: d.box, shake: 0, fall: -1 }); }
    if (l.tiles.length) { const geos = ['#e8ae62', '#ffd27a', '#f09a5a'].map(c => buildGeometry([box(0, 0, 0, 3.3, 0.7, 3.3, '#b9773a', { r: 0.3 }), box(0, 0.08, 0, 3, 0.66, 3, c, { r: 0.28 })], 2)); l.tiles.forEach((b, i) => { const g = toonMesh(geos[Math.floor(i / 49)], inkWorld); g.position.set((b.x0 + b.x1) / 2, b.y0, (b.z0 + b.z1) / 2); R.add(g); this.tileObj.push({ o: g, at: 0 }); }); }
    for (const w of this.walls) { const W = l.walls!, S = (W.x1 - W.x0) / 6, P: Prim[] = []; for (let i = 0; i < 6; i++) if (!w.holes.includes(i)) P.push(box(W.x0 + (i + 0.5) * S, 0, 0, S - 0.04, w.low ? 1 : 4.6, 0.9, w.low ? '#ffc531' : ['#ff6b52', '#9b78e8', '#3ecfa4'][w.n % 3], { r: 0.25 }), box(W.x0 + (i + 0.5) * S, w.low ? 0.2 : 1, 0, S - 1, w.low ? 0.6 : 2.4, 1, CREAM, { r: 0.2 })); const g = obj(P); g.visible = false; this.wallObj.push(g); }
    this.pool = new THREE.Mesh(new THREE.PlaneGeometry(420, 420, 1, 1), new THREE.MeshToonMaterial({ color: l.pool, gradientMap: toon.gradientMap })); this.pool.rotation.x = -Math.PI / 2; R.add(this.pool);
  }

  // ───────── Actions ─────────
  look(dx: number, dy: number) { const k = 0.0023 * profile.opt.sens; this.yaw -= dx * k; this.pitch = Math.max(-1.2, Math.min(0.6, this.pitch - dy * k)); }
  fire() {
    const r = this.st?.race; if (!r) return;
    if (!this.running) { const l = this.watchable(), i = l.findIndex(id => id === this.spect); this.spect = l[(i + 1) % Math.max(1, l.length)] ?? 0; return; }
    const n = performance.now(); if (r.stage !== 'play' || n < this.pushAt || this.stun > 0) return; this.pushAt = n + RUN.pushCd * 1000; this.sendMove(); this.net().send('push');
  }
  doDive() {
    if (!this.running || this.st!.race!.stage !== 'play' || this.stun > 0 || this.dive > 0 || !this.diveReady) return;
    const b = this.b; this.diveReady = false; this.dive = RUN.diveTime; const s = Math.sin(this.model), c = Math.cos(this.model); b.vx = s * RUN.dive; b.vz = c * RUN.dive; b.vy = b.ground ? RUN.diveUp : Math.max(b.vy, 2.6); b.ground = false; this.carry = null; sfx.jump(); this.net().send('dive');
  }
  private knock(v: { vx: number; vy: number; vz: number }) { if (this.immune > 0) return; Object.assign(this.b, v); this.b.ground = false; this.stun = RUN.stun; this.immune = 0.9; this.dive = 0; this.carry = null; this.shake = 0.5; sfx.boing(); this.stage.fx.poof(this.b.x, this.b.y + 0.3, this.b.z, '#ffc531', 10, 0.4); }
  private watchable() { return this.st!.race!.playing.filter(id => this.ents.has(id)); }

  private step(t: number) {
    const l = this.level!, b = this.b, play = this.st!.race!.stage === 'play' && t > 0, dyn = dynBoxes(l, t, this.walls, b.z);
    const act = this.locked && play && this.stun <= 0; let ix = 0, iz = 0; if (act) { ix = +(keys.has('KeyD') || keys.has('ArrowRight')) - +(keys.has('KeyA') || keys.has('ArrowLeft')); iz = +(keys.has('KeyS') || keys.has('ArrowDown')) - +(keys.has('KeyW') || keys.has('ArrowUp')); }
    const now = this.net().now(), boxes: Box[] = l.solids.concat(dyn.map(d => d.b)); l.tiles.forEach((q, i) => { const at = this.tileObj[i].at; if ((!at || now < at) && Math.abs(q.y1 - b.y) < 4 && Math.abs(q.x0 + 1.6 - b.x) < 4 && Math.abs(q.z0 + 1.6 - b.z) < 4) boxes.push(q); }); this.doorObj.forEach(d => { if (d.fall < 0) boxes.push(d.box); });
    // transporté par la plateforme sous les pieds
    this.prev = { x: b.x, y: b.y, z: b.z };
    if (this.carry) { const n = dyn.find(d => d.m && d.m === this.carry!.m); if (n) { b.x += n.b.x0 - this.carry.b.x0; b.y += n.b.y1 - this.carry.b.y1; b.z += n.b.z0 - this.carry.b.z0; } }
    this.stun -= FIX; this.immune -= FIX; this.dive -= FIX;
    const L = Math.hypot(ix, iz) || 1, sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), tx = ((ix * cs + iz * sn) / L) * RUN.speed, tz = ((-ix * sn + iz * cs) / L) * RUN.speed;
    const k = Math.min(1, FIX * (this.stun > 0 ? (b.ground ? 3 : 0.4) : this.dive > 0 ? (b.ground ? 2 : 0.6) : b.on?.slip ? 1.5 : b.ground ? 12 : 4.5)); b.vx += (tx - b.vx) * k; b.vz += (tz - b.vz) * k;
    this.coyote = b.ground ? 0.1 : this.coyote - FIX; this.jumpBuf = act && keys.has('Space') ? 0.1 : this.jumpBuf - FIX;
    if (this.jumpBuf > 0 && this.coyote > 0 && this.dive <= 0) { b.vy = RUN.jump; b.ground = false; this.coyote = this.jumpBuf = 0; this.carry = null; sfx.jump(); }
    // on se bouscule : deux coureurs ne se traversent pas
    for (const [id, e] of this.ents) if (id !== this.st!.you && this.st!.race!.playing.includes(id) && Math.abs(e.y - b.y) < 1.1) { const dx = b.x - e.x, dz = b.z - e.z, d = Math.hypot(dx, dz); if (d < 0.85 && d > 0.01) { b.vx += (dx / d) * (0.85 - d) * 14; b.vz += (dz / d) * (0.85 - d) * 14; } }
    const belt = b.ground && b.on?.belt, vx = b.vx, vz = b.vz; if (belt) { b.vx += belt[0]; b.vz += belt[1]; }
    const g0 = b.ground, vy0 = b.vy; stepBody(b, boxes, FIX, RUN.gravity); if (belt) { if (b.vx) b.vx = vx; if (b.vz) b.vz = vz; }
    if (b.bounced) { sfx.boing(); this.diveReady = true; } else if (!g0 && b.ground) { sfx.step(); this.diveReady = true; if (vy0 < -14) this.stage.fx.poof(b.x, b.y - 0.2, b.z, CREAM, 8, 0.35); }
    const on = b.ground ? dyn.find(d => d.b === b.on && d.m) : undefined; this.carry = on ? { m: on.m, b: on.b } : null;
    if (play && this.immune <= 0) { const z = hazard(l, t, b); if (z) this.knock(z); }
    if (ix || iz) { let d = Math.atan2(tx, tz) - this.model; d = Math.atan2(Math.sin(d), Math.cos(d)); this.model += d * Math.min(1, FIX * 14); }
    this.touchT -= FIX; if (play && this.touchT <= 0) for (const [i, d] of this.doorObj.entries()) if (d.fall < 0 && hits(d.box, b.x, b.y, b.z, b.r + 0.12, b.h)) { this.net().send('touch', i); this.touchT = 0.25; break; }
    const v = Math.hypot(b.vx, b.vz); if (b.ground && v > 1 && (this.stepT += FIX * v) > 2.8) { this.stepT = 0; sfx.step(); }
    if (b.y < waterAt(l, t) - 3) { b.y = waterAt(l, t) - 3; b.vy = 0; } // en attendant le verdict du serveur
  }
  private sendMove() { const b = this.b, r = (v: number) => Math.round(v * 1000) / 1000; this.sendT = 0; this.net().send('move', [r(b.x), r(b.y), r(b.z), r(this.model), this.stun > 0 ? 2 : this.dive > 0 ? 1 : 0, this.corr]); }

  // ───────── Image ─────────
  frame() {
    const n = performance.now(), dt = Math.min(0.1, (n - this.last) / 1000); this.last = n; this.t += dt; const s = this.st, r = s?.race, l = this.level; if (!s || !r || !l) return;
    const T = this.clock(), run = this.running;
    if (run) { this.acc = Math.min(this.acc + dt, 0.12); while (this.acc >= FIX) { this.acc -= FIX; this.step(T - this.acc); } this.sendT += dt; if (this.sendT > 0.048) this.sendMove(); }
    const a = this.acc / FIX, b = this.b, rt = this.net().now() - DELAY, lerp = (p: number, q: number) => p + (q - p) * a;
    for (const [id, e] of this.ents) {
      const p = s.players.find(q => q.id === id), oy = e.y, ox = e.x, oz = e.z; if (!p) { e.av.root.visible = false; continue; }
      if (id === s.you && run) { e.x = lerp(this.prev.x, b.x); e.y = lerp(this.prev.y, b.y); e.z = lerp(this.prev.z, b.z); e.yaw = this.model; e.st = this.stun > 0 ? 2 : this.dive > 0 ? 1 : 0; e.pose.speed = Math.hypot(b.vx, b.vz); e.pose.ground = b.ground; e.pose.vy = b.vy; }
      else { this.interp(e, rt); this.ride(e, T); const v = Math.hypot(e.x - ox, e.z - oz) / Math.max(dt, 0.001), vy = (e.y - oy) / Math.max(dt, 0.001); e.pose.speed = v > 30 ? 0 : e.pose.speed + (v - e.pose.speed) * 0.35; e.pose.vy = vy; e.pose.ground = Math.abs(vy) < 0.8; }
      this.show(e, p, dt, r.stage === 'outro' && r.done.includes(id));
    }
    this.animate(T, dt); this.camera(dt, T);
    const F = this.ents.get(run ? s.you : this.spect), f = F ? new THREE.Vector3(F.x, F.y, F.z) : new THREE.Vector3(...l.view.to); const c = this.stage.camera.position; this.stage.ambience(dt, this.t, f, null, false); listen(c.x, c.y, c.z, this.yaw); this.stage.render();
    if (r.stage === 'intro') { const k = Math.ceil(-T); if (k <= 3 && k >= 1 && k < this.beep) { this.beep = k; sfx.tick(); this.h.banner(String(k), '', 700); } } else if (r.stage === 'play' && this.beep > 0) { this.beep = 0; sfx.go(); if (T < 2) this.h.banner('GO !', '', 900); }
  }
  private interp(e: Ent, t: number) { const B = e.buf; if (!B.length) return; let i = B.length - 1; while (i > 0 && B[i][0] > t) i--; const a = B[i], c = B[i + 1] ?? a, k = c === a ? 0 : Math.min(1, Math.max(0, (t - a[0]) / (c[0] - a[0]))), far = Math.hypot(c[1] - a[1], c[3] - a[3]) > 4 || Math.abs(c[2] - a[2]) > 6, q = far ? Math.round(k) : k; e.x = a[1] + (c[1] - a[1]) * q; e.y = a[2] + (c[2] - a[2]) * q; e.z = a[3] + (c[3] - a[3]) * q; e.yaw = a[4] + Math.atan2(Math.sin(c[4] - a[4]), Math.cos(c[4] - a[4])) * k; e.st = a[5]; }
  /** Les autres sont affichés avec un léger retard : on les recale sur la plateforme mobile qui les porte, sinon ils flottent à côté. */
  private ride(e: Ent, T: number) {
    const t0 = T - DELAY / 1000;
    for (const m of this.level!.movers) if (m.k === 'plat') { const a = platOff(m, t0), q = shift(m.box, a[0], a[1], a[2]); if (Math.abs(q.y1 - e.y) < 0.35 && e.x > q.x0 - 0.4 && e.x < q.x1 + 0.4 && e.z > q.z0 - 0.4 && e.z < q.z1 + 0.4) { const n = platOff(m, T); e.x += n[0] - a[0]; e.y += n[1] - a[1]; e.z += n[2] - a[2]; return; } }
  }
  private show(e: Ent, p: PlayerView, dt: number, party: boolean) {
    const o = e.av.root; e.av.set(p.look, 'none', 'blob'); o.visible = true; o.position.set(e.x, e.y, e.z); o.rotation.y = e.yaw; o.scale.setScalar(1);
    e.pose.t = this.t; e.pose.ko = e.st === 2; e.pose.dash = e.st === 1; if (party) { e.pose.emote = 0; e.pose.emoteT = 0.5; } e.pose.emoteT = Math.max(0, e.pose.emoteT - dt); e.av.animate(dt, e.pose);
    if (p.id !== this.st!.you && e.name !== p.name) { e.name = p.name; if (e.label) this.stage.scene.remove(e.label); const cv = document.createElement('canvas'), g = cv.getContext('2d')!, F = '900 40px "Nunito Variable", sans-serif'; g.font = F; cv.width = g.measureText(p.name).width + 28; cv.height = 56; g.font = F; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = '#2a2140'; g.strokeText(p.name, cv.width / 2, 29); g.fillStyle = CREAM; g.fillText(p.name, cv.width / 2, 29); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; e.label = new THREE.Sprite(new THREE.SpriteMaterial({ map: t })); e.label.scale.set((cv.width / 56) * 0.5, 0.5, 1); this.stage.scene.add(e.label); }
    e.label?.position.set(e.x, e.y + 2, e.z);
  }
  private animate(t: number, dt: number) {
    const l = this.level!, now = this.net().now();
    for (const { m, o } of this.moving) {
      if (m.k === 'plat') { const [x, y, z] = platOff(m, t), b = m.box; o.position.set((b.x0 + b.x1) / 2 + x, b.y0 + y, (b.z0 + b.z1) / 2 + z); }
      else if (m.k === 'pist') { const b = shift(m.box, pistOff(m, t), 0, 0); o.position.set((b.x0 + b.x1) / 2, b.y0, (b.z0 + b.z1) / 2); }
      else if (m.k === 'spin') o.rotation.y = -spinAngle(m, t);
      else if (m.k === 'ham') { const { a } = hamPos(m, t); if (m.axis === 'x') o.rotation.z = a; else o.rotation.x = -a; }
      else { const q = ballPos(m, t); o.position.set(q.x, q.y, q.z); o.rotation.x = q.u * 30; o.scale.setScalar(Math.min(1, q.u * 14, (1 - q.u) * 14)); }
    }
    this.walls.forEach((w, i) => { const o = this.wallObj[i], on = wallBoxes(l, w, t)[0]; o.visible = !!on; if (on) o.position.z = (on.z0 + on.z1) / 2; });
    for (const d of this.doorObj) { d.shake = Math.max(0, d.shake - dt); d.o.rotation.z = Math.sin(d.shake * 50) * d.shake * 0.12; if (d.fall >= 0) { d.fall += dt * 2.4; d.o.rotation.x = -Math.min(1.5, d.fall * d.fall * 1.5); d.o.visible = d.fall < 3; } }
    this.tileObj.forEach((q, i) => { if (!q.at) return; const left = (q.at - now) / 1000, b = l.tiles[i]; if (left > 0) q.o.position.set((b.x0 + b.x1) / 2 + Math.sin(now * 0.05 + i) * 0.07, b.y0 - 0.12, (b.z0 + b.z1) / 2); else { q.o.position.y = b.y0 - 9 * left * left; q.o.rotation.x = -left * 1.5; q.o.visible = left > -1.2; } });
    if (this.pool) { this.pool.position.set(0, waterAt(l, t) + Math.sin(this.t * 1.3) * 0.12, 0); }
  }
  private camera(dt: number, T: number) {
    const cam = this.stage.camera, s = this.st!, r = s.race!, l = this.level!; let o = { x: this.b.x, y: this.b.y, z: this.b.z }; const me = this.ents.get(s.you); if (this.running && me) o = me;
    if (r.stage === 'intro' && T < -2.2) { const k = Math.min(1, Math.max(0, (T + 6) / 3.8)), v = l.view; cam.position.set(v.from[0] * Math.cos(k * 0.9) + v.to[0] * Math.sin(k * 0.5), v.from[1] + k * 2, v.from[2] - k * (l.finish && !l.rise ? 34 : 4)); cam.lookAt(v.to[0], v.to[1], v.to[2] - k * (l.finish && !l.rise ? 34 : 0)); this.camD = 14; return; }
    if (!this.running) { const w = this.watchable(); if (!w.includes(this.spect)) this.spect = w[0] ?? r.done[0] ?? 0; const e = this.ents.get(this.spect); if (e) o = e; else { cam.position.set(...l.view.from); cam.lookAt(...l.view.to); return; } }
    const cp = Math.cos(this.pitch), d = { x: -Math.sin(this.yaw) * cp, y: Math.sin(this.pitch), z: -Math.cos(this.yaw) * cp }, ty = o.y + 1.7; let want = 6.4;
    for (const q of l.solids) want = Math.min(want, rayBox(q, o.x, ty, o.z, -d.x, -d.y, -d.z) - 0.3); want = Math.max(1.2, want); this.camD += (want - this.camD) * (want < this.camD - 4 ? Math.min(1, dt * 5) : want < this.camD ? 1 : Math.min(1, dt * 6));
    this.shake = Math.max(0, this.shake - dt * 2); const j = this.shake * 0.15; cam.position.set(o.x - d.x * this.camD + (Math.random() - 0.5) * j, ty - d.y * this.camD + (Math.random() - 0.5) * j, o.z - d.z * this.camD); cam.lookAt(cam.position.x + d.x, cam.position.y + d.y, cam.position.z + d.z);
  }
}
